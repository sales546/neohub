"use client";

/* eslint-disable react-hooks/immutability -- MC2 UI component, kept close to the original */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertTriangle, CheckCircle2, Info, Loader2, X, XCircle } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------- store */

export type ToastVariant = "default" | "success" | "error" | "info" | "warning" | "loading";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  description?: string;
  variant?: ToastVariant;
  /** Milliseconds before it closes on its own. Use Infinity to keep it open. */
  duration?: number;
  action?: ToastAction;
  /** Reuse an id to update a toast in place. */
  id?: number;
}

export interface ToastData {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
  duration: number;
  action?: ToastAction;
  /** Bumps when the toast is updated, so its timer restarts. */
  version: number;
}

const DEFAULT_DURATION = 4500;
let toasts: ToastData[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const EMPTY: ToastData[] = [];

function emit() {
  for (const l of listeners) l();
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
const getSnapshot = () => toasts;
const getServerSnapshot = () => EMPTY;

function push(title: string, opts: ToastOptions = {}): number {
  const existing = opts.id !== undefined ? toasts.find((t) => t.id === opts.id) : undefined;
  if (existing) {
    toasts = toasts.map((t) =>
      t.id === existing.id
        ? {
            ...t,
            title,
            description: opts.description,
            variant: opts.variant ?? t.variant,
            action: opts.action,
            duration: opts.duration ?? (opts.variant === "loading" ? Infinity : DEFAULT_DURATION),
            version: t.version + 1,
          }
        : t,
    );
    emit();
    return existing.id;
  }
  seq += 1;
  const variant = opts.variant ?? "default";
  const data: ToastData = {
    id: opts.id ?? seq,
    title,
    description: opts.description,
    variant,
    action: opts.action,
    duration: opts.duration ?? (variant === "loading" ? Infinity : DEFAULT_DURATION),
    version: 0,
  };
  toasts = [...toasts, data];
  emit();
  return data.id;
}

type VariantFn = (title: string, opts?: Omit<ToastOptions, "variant">) => number;

/** Show a toast from anywhere: toast("Saved"), toast.success(...), toast.promise(...). */
export const toast = Object.assign((title: string, opts?: ToastOptions) => push(title, opts), {
  success: ((t, o) => push(t, { ...o, variant: "success" })) as VariantFn,
  error: ((t, o) => push(t, { ...o, variant: "error" })) as VariantFn,
  info: ((t, o) => push(t, { ...o, variant: "info" })) as VariantFn,
  warning: ((t, o) => push(t, { ...o, variant: "warning" })) as VariantFn,
  loading: ((t, o) => push(t, { ...o, variant: "loading" })) as VariantFn,
  dismiss(id?: number) {
    toasts = id === undefined ? [] : toasts.filter((t) => t.id !== id);
    emit();
  },
  promise<T>(
    promise: Promise<T>,
    msgs: { loading: string; success: string | ((v: T) => string); error: string | ((e: unknown) => string) },
  ) {
    const id = push(msgs.loading, { variant: "loading" });
    promise.then(
      (v) => push(typeof msgs.success === "function" ? msgs.success(v) : msgs.success, { id, variant: "success" }),
      (e) => push(typeof msgs.error === "function" ? msgs.error(e) : msgs.error, { id, variant: "error" }),
    );
    return promise;
  },
});

/* ---------------------------------------------------------------- view */

const ICONS: Record<ToastVariant, { icon: ReactNode; tone: string }> = {
  default: { icon: null, tone: "" },
  success: { icon: <CheckCircle2 className="size-[18px]" />, tone: "text-emerald-600 dark:text-emerald-400" },
  error: { icon: <XCircle className="size-[18px]" />, tone: "text-destructive" },
  info: { icon: <Info className="size-[18px]" />, tone: "text-chart-3" },
  warning: { icon: <AlertTriangle className="size-[18px]" />, tone: "text-chart-4" },
  loading: { icon: <Loader2 className="size-[18px] animate-spin" />, tone: "text-muted-foreground" },
};

const BAR: Record<ToastVariant, string> = {
  default: "bg-foreground/40",
  success: "bg-emerald-500",
  error: "bg-destructive",
  info: "bg-chart-3",
  warning: "bg-chart-4",
  loading: "bg-muted-foreground",
};

export type ToasterPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

export interface StackedPulseToastsProps {
  position?: ToasterPosition;
  /** How many toasts stay visible in the collapsed stack. */
  visibleToasts?: number;
  /** Gap between toasts when the stack is expanded. */
  gap?: number;
  /** Always show every toast expanded. */
  expand?: boolean;
  /** Pin the toaster to its nearest positioned parent instead of the viewport. */
  contained?: boolean;
  /** Keyboard shortcut (with Alt) that moves focus to the toasts. */
  hotkey?: string;
  className?: string;
}

interface ItemProps {
  t: ToastData;
  index: number;
  front: number;
  offset: number;
  expanded: boolean;
  paused: boolean;
  visible: number;
  fromTop: boolean;
  onHeight: (id: number, h: number) => void;
}

function ToastItem({ t, index, front, offset, expanded, paused, visible, fromTop, onHeight }: ItemProps) {
  const reduce = useReducedMotion();
  const innerRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const animRef = useRef<Animation | null>(null);
  const remaining = useRef(t.duration);
  const startedAt = useRef(0);
  const dir = fromTop ? 1 : -1;

  // Report our natural height so the stack can lay itself out.
  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => onHeight(t.id, el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [t.id, onHeight]);

  // Restart the timer and progress bar when the toast is created or updated.
  useEffect(() => {
    remaining.current = t.duration;
    animRef.current?.cancel();
    animRef.current = null;
    if (!Number.isFinite(t.duration) || !barRef.current) return;
    animRef.current = barRef.current.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], {
      duration: t.duration,
      fill: "forwards",
      easing: "linear",
    });
    animRef.current.pause();
    return () => {
      animRef.current?.cancel();
      animRef.current = null;
    };
  }, [t.version, t.duration]);

  // Count down only while the stack is not hovered, focused or hidden.
  useEffect(() => {
    if (paused || !Number.isFinite(t.duration)) {
      animRef.current?.pause();
      return;
    }
    animRef.current?.play();
    startedAt.current = Date.now();
    const timer = setTimeout(() => toast.dismiss(t.id), Math.max(0, remaining.current));
    return () => {
      clearTimeout(timer);
      remaining.current -= Date.now() - startedAt.current;
    };
  }, [paused, t.id, t.duration, t.version]);

  const hidden = index >= visible;
  const y = expanded ? dir * offset : dir * index * 14;
  const scale = expanded ? 1 : 1 - index * 0.055;
  const { icon, tone } = ICONS[t.variant];

  return (
    <motion.li
      role={t.variant === "error" ? "alert" : "status"}
      aria-atomic="true"
      tabIndex={hidden ? -1 : 0}
      onKeyDown={(e) => {
        if (e.key === "Escape" || e.key === "Delete") {
          e.preventDefault();
          toast.dismiss(t.id);
        }
      }}
      drag={reduce ? false : "x"}
      dragSnapToOrigin
      dragElastic={0.6}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 600) toast.dismiss(t.id);
      }}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: dir * -40, scale: 0.96 }}
      animate={{
        opacity: hidden ? 0 : 1,
        y,
        scale,
        height: !expanded && index > 0 && front > 0 ? front : "auto",
      }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, y: y + dir * -24, scale: scale * 0.94, transition: { duration: 0.2 } }}
      transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 420, damping: 36, mass: 0.9 }}
      style={{ zIndex: 100 - index, transformOrigin: fromTop ? "bottom center" : "top center" }}
      className={cn(
        "absolute inset-x-0 cursor-grab touch-pan-y overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-[0_14px_40px_-18px_rgba(0,0,0,0.4)] outline-none select-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring",
        fromTop ? "top-0" : "bottom-0",
        hidden && "pointer-events-none",
      )}
      aria-hidden={hidden || undefined}
    >
      <div
        ref={innerRef}
        className={cn("flex items-start gap-3 p-4 pr-10 transition-opacity", !expanded && index > 0 && "opacity-0")}
      >
        {icon && (
          <span className={cn("relative mt-px grid shrink-0 place-items-center", tone)} aria-hidden>
            {!reduce && t.variant !== "loading" && (
              <motion.span
                key={t.version}
                className="absolute inset-0 rounded-full bg-current"
                initial={{ opacity: 0.35, scale: 0.6 }}
                animate={{ opacity: 0, scale: 2.2 }}
                transition={{ duration: 0.9, ease: "easeOut" }}
              />
            )}
            {icon}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-snug font-semibold">{t.title}</p>
          {t.description && <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{t.description}</p>}
        </div>
        {t.action && (
          <button
            type="button"
            onClick={() => {
              t.action?.onClick();
              toast.dismiss(t.id);
            }}
            className="shrink-0 self-center rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover"
          >
            {t.action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => toast.dismiss(t.id)}
        className="absolute top-3 right-3 grid size-6 place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="size-3.5" aria-hidden />
      </button>
      {Number.isFinite(t.duration) && (
        <span className="absolute inset-x-0 bottom-0 h-0.5 bg-muted" aria-hidden>
          <span ref={barRef} className={cn("block h-full origin-left opacity-70", BAR[t.variant])} />
        </span>
      )}
    </motion.li>
  );
}

/** A Sonner-style toaster: toasts stack into a deck, fan out on hover, pause while hovered and swipe away. */
export default function StackedPulseToasts({
  position = "bottom-right",
  visibleToasts = 3,
  gap = 12,
  expand = false,
  contained = false,
  hotkey = "t",
  className,
}: StackedPulseToastsProps) {
  const list = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [docHidden, setDocHidden] = useState(false);
  const [heights, setHeights] = useState<Record<number, number>>({});
  const listRef = useRef<HTMLOListElement>(null);
  const fromTop = position.startsWith("top");

  const onHeight = useCallback(
    (id: number, h: number) => setHeights((cur) => (cur[id] === h ? cur : { ...cur, [id]: h })),
    [],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === hotkey.toLowerCase()) {
        const first = listRef.current?.querySelector<HTMLElement>("li");
        first?.focus();
      }
    };
    const onVis = () => setDocHidden(document.visibilityState === "hidden");
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [hotkey]);

  const ordered = [...list].reverse(); // newest first
  const expanded = expand || hovered || focused;
  const front = heights[ordered[0]?.id] ?? 0;
  let acc = 0;
  const offsets = ordered.map((t, i) => {
    const o = acc;
    if (i < visibleToasts) acc += (heights[t.id] ?? front) + gap;
    return o;
  });
  const stackHeight = expanded ? Math.max(0, acc - gap) : front + Math.min(ordered.length - 1, visibleToasts - 1) * 14;

  return (
    <section
      aria-label={`Notifications (Alt+${hotkey.toUpperCase()})`}
      className={cn(
        "pointer-events-none z-50 flex w-full p-4 sm:p-6",
        contained ? "absolute inset-x-0" : "fixed inset-x-0",
        fromTop ? "top-0 items-start" : "bottom-0 items-end",
        position.endsWith("left") ? "justify-start" : position.endsWith("center") ? "justify-center" : "justify-end",
        className,
      )}
    >
      <ol
        ref={listRef}
        aria-live="polite"
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
        }}
        style={{ height: ordered.length ? stackHeight : 0 }}
        className={cn(
          "relative w-full max-w-[22rem] transition-[height] duration-300",
          ordered.length > 0 && "pointer-events-auto",
        )}
      >
        <AnimatePresence initial={false}>
          {ordered.map((t, i) => (
            <ToastItem
              key={t.id}
              t={t}
              index={i}
              front={front}
              offset={offsets[i]}
              expanded={expanded}
              paused={expanded || docHidden}
              visible={visibleToasts}
              fromTop={fromTop}
              onHeight={onHeight}
            />
          ))}
        </AnimatePresence>
      </ol>
    </section>
  );
}
