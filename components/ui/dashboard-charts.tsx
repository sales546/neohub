"use client";

/** The dashboard's charts: week bars, half-ring gauge, this-period-against-last bars, ring and ranking. All take plain numbers. */
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Avatar, Card, CardTitle, Highlight, useCountUp } from "@/components/ui/dashboard-blocks";
import { E_INOUT, E_OUT, E_P4, cardV, rowV } from "@/lib/dashboard-motion";

export interface Bar {
  /** Short label under the bar. */
  d: string;
  /** The same label in full, for screen readers. */
  full: string;
  /** Height, 0 to 100. */
  v: number;
  /** Shown above the bar when it is picked. */
  tip: string;
  tone?: "plan" | "mid" | "light" | "dark";
}

/** Rounded bars that grow in; pointing at one shows its value. "plan" bars are hatched. */
export function BarsCard({ title, note, bars, start = 0, area }: { title: string; /** Read out by screen readers. */ note: string; bars: Bar[]; /** The bar picked at first. */ start?: number; area?: string }) {
  const cardRef = useRef<HTMLElement | null>(null);
  const barRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const [sel, setSel] = useState(start);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [ready, setReady] = useState(false);
  const id = useId();

  useLayoutEffect(() => {
    const place = () => {
      const c = cardRef.current;
      const b = barRefs.current[sel];
      const t = tipRef.current;
      if (!c || !b || !t) return;
      const cr = c.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      setPos({ x: br.left + br.width / 2 - cr.left - t.offsetWidth / 2, y: br.top - cr.top - t.offsetHeight - 12 });
    };
    place();
    const c = cardRef.current;
    if (!c) return;
    const ro = new ResizeObserver(place);
    ro.observe(c);
    return () => ro.disconnect();
  }, [sel, ready]);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 950);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <motion.section
      ref={(el: HTMLElement | null) => {
        cardRef.current = el;
      }}
      variants={cardV}
      style={area ? { gridArea: area } : undefined}
      aria-labelledby={`${id}-h`}
      className="relative flex min-w-0 flex-col rounded-[20px] bg-card p-[18px] shadow-[var(--fy-shadow)] sm:p-5"
    >
      <CardTitle id={`${id}-h`}>{title}</CardTitle>
      <p className="sr-only">{note}</p>
      <ol className="mt-5 grid min-h-[170px] flex-1 gap-2 sm:gap-3 xl:min-h-[150px]" style={{ gridTemplateColumns: `repeat(${bars.length},minmax(0,1fr))` }}>
        {bars.map((bar, i) => (
          <li key={bar.full} className="grid min-w-0 grid-rows-[1fr_auto] gap-2.5">
            <button
              ref={(el) => {
                barRefs.current[i] = el;
              }}
              type="button"
              aria-label={`${bar.full}: ${bar.tip}`}
              aria-pressed={sel === i}
              onPointerEnter={() => setSel(i)}
              onFocus={() => setSel(i)}
              onClick={() => setSel(i)}
              style={{ height: `${bar.v}%` }}
              className="fy-focus relative min-h-10 w-full self-end overflow-hidden rounded-full [-webkit-tap-highlight-color:transparent]"
            >
              <motion.span
                initial={{ y: "101%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 1, ease: E_P4, delay: 0.55 + i * 0.07 }}
                className={`absolute inset-0 rounded-[inherit] transition-[filter] hover:brightness-110 ${
                  bar.tone === "plan" ? "fy-hatch" : bar.tone === "mid" ? "bg-[var(--fy-700)]" : bar.tone === "light" ? "bg-[var(--fy-400)]" : "bg-[var(--fy-strong)]"
                }`}
              />
            </button>
            <span aria-hidden="true" className={`text-center text-sm ${sel === i ? "font-semibold text-foreground" : "text-[var(--fy-faint)]"}`}>
              {bar.d}
            </span>
          </li>
        ))}
      </ol>
      <motion.div
        ref={tipRef}
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ x: pos.x, y: pos.y, opacity: ready ? 1 : 0, scale: ready ? 1 : 0.8 }}
        transition={{ x: { duration: 0.45, ease: E_OUT }, y: { duration: 0.45, ease: E_OUT }, opacity: { duration: 0.3 }, scale: { type: "spring", bounce: 0, duration: 0.45 } }}
        className="fy-stem pointer-events-none absolute left-0 top-0 z-[2] whitespace-nowrap rounded-[7px] bg-card px-2 py-[3px] text-[11px] font-semibold shadow-[0_0_0_1px_var(--border),0_6px_16px_-8px_rgb(19_26_21/0.35)]"
      >
        {bars[sel]?.tip}
      </motion.div>
    </motion.section>
  );
}

/** A half ring in three parts: filled, dark and hatched. The first part's share is the big number. */
export function Gauge({ parts, caption }: { parts: [number, number, number]; caption: string }) {
  const raw = useId();
  const pid = `fy-hatch-${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const total = parts.reduce((a, b) => a + b, 0);
  const share = (n: number) => (total ? (n / total) * 100 : 0);
  const pct = useCountUp(Math.round(share(parts[0])), { duration: 1.3, delay: 0.5 });
  const segs = parts.map((n, k) => ({ k, len: share(n), off: -share(parts.slice(0, k).reduce((a, b) => a + b, 0)) }));
  const stroke = ["var(--fy-700)", "var(--fy-strong)", `url(#${pid})`];
  const D = "M32 120a98 98 0 0 1 196 0";
  return (
    <div className="relative mx-auto mt-3 grid w-full max-w-[290px] flex-1 place-items-end">
      <svg viewBox="0 0 260 142" className="h-auto w-full overflow-visible" aria-hidden="true">
        <defs>
          <pattern id={pid} patternUnits="userSpaceOnUse" width="8" height="8">
            <rect width="8" height="8" style={{ fill: "var(--card)" }} />
            <path d="M-2 2l4-4M0 8l8-8M6 10l4-4" style={{ stroke: "var(--fy-hatch)", strokeWidth: 2 }} />
          </pattern>
        </defs>
        <path d={D} pathLength={100} fill="none" strokeWidth={44} strokeLinecap="round" style={{ stroke: "var(--muted)" }} />
        {[...segs].reverse().map((s, i) => (
          <motion.path
            key={s.k}
            d={D}
            pathLength={100}
            fill="none"
            strokeWidth={44}
            strokeLinecap="round"
            style={{ stroke: stroke[s.k] }}
            initial={{ strokeDasharray: "0 100", strokeDashoffset: 0, opacity: 0 }}
            animate={{ strokeDasharray: `${s.len} 100`, strokeDashoffset: s.off, opacity: s.len < 0.5 ? 0 : 1 }}
            transition={{ duration: 1.3, ease: E_INOUT, delay: 0.45 + (2 - i) * 0.08 }}
          />
        ))}
      </svg>
      <p className="absolute inset-x-0 bottom-0 grid justify-items-center">
        <span className="text-[44px] font-semibold leading-none tracking-[-0.05em] xl:text-[48px]">{Math.round(pct)}%</span>
        <span className="mt-1 text-[13px] text-muted-foreground">{caption}</span>
      </p>
    </div>
  );
}

const TINTS = ["var(--fy-700)", "#3b5bdb", "#1f9e8f", "#f08c3c", "#e64980", "#7a4bc9", "#c99a12", "#64748b"];
const tint = (i: number) => TINTS[i % TINTS.length];

/** Numbers can be written as money or units: `format` is what Intl.NumberFormat takes. */
interface NumberStyle {
  format?: Intl.NumberFormatOptions;
  locale?: string;
}

/** Two bars side by side for every label: this period and the one before (hatched). */
export function CompareBars({ title, rows, now = "This period", before = "Last period", area, format, locale = "en-US" }: { title: string; rows: { label: string; now: number; before: number }[]; now?: string; before?: string; area?: string } & NumberStyle) {
  const [hoverBar, setHoverBar] = useState<number | null>(null);
  const max = Math.max(1, ...rows.flatMap((r) => [r.now, r.before]));
  const fmt = (n: number) => n.toLocaleString(locale, format);
  return (
    <Card label={title} area={area}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>{title}</CardTitle>
        <span className="flex items-center gap-3 text-[12.5px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[var(--fy-700)]" /> {now}</span>
          <span className="flex items-center gap-1.5"><span className="fy-sw-hatch h-2.5 w-2.5 rounded-full" /> {before}</span>
        </span>
      </div>
      <div className="relative mt-4 flex h-[220px] items-end gap-1.5 sm:gap-2.5" onMouseLeave={() => setHoverBar(null)}>
        {rows.map((r, i) => (
          <button key={r.label} type="button" onMouseEnter={() => setHoverBar(i)} onFocus={() => setHoverBar(i)} aria-label={`${r.label}: ${now} ${fmt(r.now)}, ${before} ${fmt(r.before)}`} className="fy-focus relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5 rounded-lg">
            {hoverBar === i ? (
              <span className="absolute -top-1 z-[2] whitespace-nowrap rounded-lg bg-foreground px-2 py-1 text-[11.5px] font-semibold text-card">{fmt(r.now)} vs {fmt(r.before)}</span>
            ) : null}
            <span className="flex h-[180px] w-full items-end justify-center gap-[3px]">
              <motion.span className="fy-sw-hatch w-[38%] rounded-t-[6px]" initial={{ height: 0 }} animate={{ height: `${(r.before / max) * 100}%` }} transition={{ duration: 0.8, ease: E_OUT, delay: 0.3 + i * 0.03 }} />
              <motion.span className={`w-[38%] rounded-t-[6px] ${hoverBar === i ? "bg-[var(--fy-600)]" : "bg-[var(--fy-700)]"}`} initial={{ height: 0 }} animate={{ height: `${(r.now / max) * 100}%` }} transition={{ duration: 0.8, ease: E_OUT, delay: 0.35 + i * 0.03 }} />
            </span>
            <span className="max-w-full truncate text-[11px] text-muted-foreground">{r.label}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}

/** Whole percentages that always add up to 100: the largest remainders are rounded up. */
function shares(parts: number[]) {
  const sum = parts.reduce((a, b) => a + b, 0) || 1;
  const exact = parts.map((v) => (v / sum) * 100);
  const whole = exact.map(Math.floor);
  const left = 100 - whole.reduce((a, b) => a + b, 0);
  const byRest = exact.map((v, i) => ({ i, rest: v - whole[i] })).sort((a, b) => b.rest - a.rest);
  byRest.slice(0, left).forEach(({ i }) => (whole[i] += 1));
  return whole;
}

/** A ring split into slices, with its list. Point at a slice or a line to read its value. */
export function RingCard({ title, slices, totalLabel, area, format, locale = "en-US" }: { title: string; slices: { id: string; name: string; value: number }[]; totalLabel: string; area?: string } & NumberStyle) {
  const [hoverSlice, setHoverSlice] = useState<number | null>(null);
  const total = slices.reduce((a, s) => a + s.value, 0);
  const pct = shares(slices.map((s) => s.value));
  const fmt = (n: number) => n.toLocaleString(locale, format);
  const R = 52;
  const C = 2 * Math.PI * R;
  return (
    <Card label={title} area={area}>
      <CardTitle>{title}</CardTitle>
      <div className="mt-3 grid items-center gap-4 sm:grid-cols-[136px_minmax(0,1fr)]">
        <div className="relative mx-auto h-[136px] w-[136px]">
          <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90" aria-hidden="true">
            {slices.map((h, i) => {
              const len = total ? (h.value / total) * C : 0;
              const off = total ? (slices.slice(0, i).reduce((a, x) => a + x.value, 0) / total) * C : 0;
              return (
                <motion.circle
                  key={h.id}
                  cx="65"
                  cy="65"
                  r={R}
                  fill="none"
                  stroke={tint(i)}
                  strokeWidth={hoverSlice === i ? 18 : 13}
                  strokeDashoffset={-off}
                  opacity={hoverSlice === null || hoverSlice === i ? 1 : 0.35}
                  initial={{ strokeDasharray: `0 ${C}` }}
                  animate={{ strokeDasharray: `${Math.max(0, len - 2)} ${C}` }}
                  transition={{ duration: 0.9, ease: E_OUT, delay: 0.3 + i * 0.08 }}
                  onMouseEnter={() => setHoverSlice(i)}
                  onMouseLeave={() => setHoverSlice(null)}
                  style={{ transition: "stroke-width .25s, opacity .25s" }}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
            <b className="text-[22px] font-semibold leading-none">{fmt(hoverSlice === null ? total : slices[hoverSlice].value)}</b>
            <span className="mt-1 line-clamp-2 max-w-[84px] break-words text-[11px] leading-[1.2] text-muted-foreground">{hoverSlice === null ? totalLabel : slices[hoverSlice].name}</span>
          </div>
        </div>
        <ul className="grid min-w-0 gap-1">
          {slices.map((h, i) => (
            <li key={h.id} className="min-w-0">
              <button type="button" title={h.name} onMouseEnter={() => setHoverSlice(i)} onMouseLeave={() => setHoverSlice(null)} onFocus={() => setHoverSlice(i)} onBlur={() => setHoverSlice(null)} className={`fy-focus flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13.5px] ${hoverSlice === i ? "bg-muted" : ""}`}>
                <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: tint(i) }} />
                <span className="min-w-0 flex-1 truncate">{h.name}</span>
                <b className="flex-none font-semibold tabular-nums">{pct[i]}%</b>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

/** Ranked people or places, each with a bar against the first one. */
export function RankCard({ title, rows, q = "", empty = "Nothing to show yet.", area }: { title: string; rows: { id: string; name: string; note: string; score: number; tint?: string }[]; q?: string; empty?: string; area?: string }) {
  return (
    <Card label={title} area={area}>
      <CardTitle>{title}</CardTitle>
      <ol className="mt-3 grid gap-2">
        {rows.map((c, i) => (
          <motion.li key={c.id} custom={i} variants={rowV} className="flex items-center gap-3">
            <span className="w-4 text-[12.5px] font-semibold text-muted-foreground">{i + 1}</span>
            {c.tint ? <Avatar name={c.name} tint={c.tint} size={34} /> : null}
            <span className="min-w-0 flex-1">
              <b className="block truncate text-[14px] font-semibold"><Highlight text={c.name} q={q} /></b>
              <span className="text-[12px] text-muted-foreground">{c.note}</span>
            </span>
            <span className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
              <motion.span className="block h-full rounded-full bg-[var(--fy-600)]" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (c.score / Math.max(1, rows[0]?.score ?? 1)) * 100)}%` }} transition={{ duration: 0.8, ease: E_OUT }} />
            </span>
          </motion.li>
        ))}
      </ol>
      {!rows.length ? <p className="mt-3 text-sm text-muted-foreground">{empty}</p> : null}
    </Card>
  );
}
