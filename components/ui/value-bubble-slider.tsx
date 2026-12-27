"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ValueBubbleSliderProps {
  /** Controlled values. One number for a single thumb, two for a range. */
  value?: number[];
  defaultValue?: number[];
  onValueChange?: (value: number[]) => void;
  /** Fires when the user lets go of a thumb. */
  onValueCommit?: (value: number[]) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Smallest gap between two range thumbs. */
  minStepsBetween?: number;
  label?: string;
  /** Shown on the right of the label row, e.g. an icon. */
  labelAddon?: ReactNode;
  formatValue?: (v: number) => string;
  /** Labelled ticks under the track. */
  marks?: { value: number; label?: string }[];
  /** When to show the floating value bubble. */
  showBubble?: "always" | "active" | "never";
  disabled?: boolean;
  className?: string;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** A slider with one or two thumbs, a floating value bubble, optional marks and full keyboard support. */
export default function ValueBubbleSlider({
  value,
  defaultValue = [40],
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  minStepsBetween = 0,
  label = "Volume",
  labelAddon,
  formatValue = (v) => String(v),
  marks,
  showBubble = "active",
  disabled = false,
  className,
}: ValueBubbleSliderProps) {
  const reduce = useReducedMotion();
  const [inner, setInner] = useState(defaultValue);
  const vals = value ?? inner;
  const [active, setActive] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const range = max - min || 1;
  const decimals = (String(step).split(".")[1] ?? "").length;

  const pct = (v: number) => ((clamp(v, min, max) - min) / range) * 100;
  const snap = (v: number) => Number((Math.round((v - min) / step) * step + min).toFixed(decimals));

  const update = (i: number, raw: number) => {
    const gap = minStepsBetween * step;
    let v = clamp(snap(raw), min, max);
    if (vals.length > 1) {
      if (i > 0) v = Math.max(v, vals[i - 1] + gap);
      if (i < vals.length - 1) v = Math.min(v, vals[i + 1] - gap);
    }
    if (v === vals[i]) return vals;
    const next = vals.map((x, j) => (j === i ? v : x));
    if (value === undefined) setInner(next);
    onValueChange?.(next);
    return next;
  };

  const valueAt = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return min;
    const rect = el.getBoundingClientRect();
    return min + clamp((clientX - rect.left) / rect.width, 0, 1) * range;
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    const v = valueAt(e.clientX);
    let i = 0;
    vals.forEach((x, j) => {
      if (Math.abs(x - v) < Math.abs(vals[i] - v) || (Math.abs(x - v) === Math.abs(vals[i] - v) && v > x)) i = j;
    });
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(i);
    update(i, v);
    const thumb = e.currentTarget.querySelectorAll<HTMLElement>("[role=slider]")[i];
    thumb?.focus({ preventScroll: true });
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (active === null || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    update(active, valueAt(e.clientX));
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (active === null) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    setActive(null);
    onValueCommit?.(vals);
  };

  const onKey = (i: number) => (e: KeyboardEvent<HTMLSpanElement>) => {
    if (disabled) return;
    const big = Math.max(step, step * Math.round(range / step / 10));
    const map: Record<string, number> = {
      ArrowRight: vals[i] + step,
      ArrowUp: vals[i] + step,
      ArrowLeft: vals[i] - step,
      ArrowDown: vals[i] - step,
      PageUp: vals[i] + big,
      PageDown: vals[i] - big,
      Home: min,
      End: max,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    const next = update(i, map[e.key]);
    onValueCommit?.(next);
  };

  const lo = vals.length > 1 ? pct(vals[0]) : 0;
  const hi = pct(vals[vals.length - 1]);
  const summary = vals.map(formatValue).join(" – ");

  return (
    <div className={cn("w-full select-none", disabled && "opacity-50", className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <span id={labelId} className="text-sm font-medium text-foreground">
          {label}
        </span>
        <span className="flex items-center gap-2 text-sm tabular-nums text-muted-foreground">
          {summary}
          {labelAddon}
        </span>
      </div>

      <div
        ref={trackRef}
        className={cn("relative flex h-6 touch-none items-center", disabled ? "cursor-not-allowed" : "cursor-pointer")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div className="absolute inset-y-0 rounded-full bg-primary" style={{ left: `${lo}%`, right: `${100 - hi}%` }} />
        </div>

        {vals.map((v, i) => {
          const bubble = showBubble === "always" || (showBubble === "active" && (active === i || hover === i));
          return (
            <span
              key={i}
              role="slider"
              tabIndex={disabled ? -1 : 0}
              aria-labelledby={vals.length > 1 ? undefined : labelId}
              aria-label={vals.length > 1 ? `${label} ${i === 0 ? "minimum" : "maximum"}` : undefined}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={v}
              aria-valuetext={formatValue(v)}
              aria-orientation="horizontal"
              aria-disabled={disabled || undefined}
              onKeyDown={onKey(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover((h) => (h === i ? null : h))}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover((h) => (h === i ? null : h))}
              className="absolute top-1/2 z-10 block size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-background shadow-md outline-none transition-[box-shadow,transform] hover:scale-110 focus-visible:ring-4 focus-visible:ring-ring/40"
              style={{ left: `${pct(v)}%` }}
            >
              <AnimatePresence>
                {bubble && (
                  <motion.span
                    aria-hidden
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.8 }}
                    transition={{ duration: reduce ? 0 : 0.15 }}
                    className="pointer-events-none absolute bottom-full left-1/2 mb-2.5 -translate-x-1/2 rounded-md bg-primary px-2 py-1 text-xs font-semibold whitespace-nowrap text-primary-foreground tabular-nums shadow-lg"
                  >
                    {formatValue(v)}
                    <span className="absolute top-full left-1/2 -mt-1 size-2 -translate-x-1/2 rotate-45 bg-primary" />
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
          );
        })}
      </div>

      {marks && marks.length > 0 && (
        <div className="relative mt-1.5 h-5" aria-hidden>
          {marks.map((m) => {
            const inRange = m.value >= (vals.length > 1 ? vals[0] : min) && m.value <= vals[vals.length - 1];
            return (
              <span key={m.value} className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `${pct(m.value)}%` }}>
                <span className={cn("h-1.5 w-px", inRange ? "bg-primary" : "bg-border")} />
                {m.label && <span className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">{m.label}</span>}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
