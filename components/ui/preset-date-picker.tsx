"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useAnchored } from "@/lib/use-anchored";
import { cn } from "@/lib/utils";

export interface DatePreset {
  label: string;
  /** Days from today. */
  days: number;
}

export interface PresetDatePickerProps {
  value?: Date | null;
  onChange?: (d: Date) => void;
  placeholder?: string;
  presets?: DatePreset[];
  /** Days before this are disabled. */
  minDate?: Date;
  /** Fixed by default: the server and the browser must write the same text. */
  locale?: string;
  /** 0 for Sunday, 1 for Monday. */
  weekStart?: 0 | 1;
  /** Names the field for screen readers. */
  label?: string;
  /** Id of the button, for a <label htmlFor>. */
  id?: string;
  className?: string;
}

const DAY = 86_400_000;
const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const same = (a?: Date | null, b?: Date | null) => !!a && !!b && a.toDateString() === b.toDateString();
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const DEFAULT_PRESETS: DatePreset[] = [
  { label: "Today", days: 0 },
  { label: "Tomorrow", days: 1 },
  { label: "In 3 days", days: 3 },
  { label: "In a week", days: 7 },
  { label: "In 2 weeks", days: 14 },
  { label: "In a month", days: 30 },
];

/**
 * A button that opens a small popover: quick picks on the left, a month calendar on the right.
 * Arrow keys move through days, Page Up/Down change month, Enter picks, Escape closes.
 */
export default function PresetDatePicker({ value, onChange, placeholder = "Pick a date", presets = DEFAULT_PRESETS, minDate, locale = "en-US", weekStart = 0, label, id, className }: PresetDatePickerProps) {
  const reduce = useReducedMotion();
  const [inner, setInner] = useState<Date | null>(value ?? null);
  const selected = value !== undefined ? value : inner;
  const [open, setOpen] = useState(false);
  const today = useMemo(() => startOf(new Date()), []);
  const [focus, setFocus] = useState<Date>(selected ?? today);
  const [dir, setDir] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialogId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const pos = useAnchored(open, trigger, panel, setOpen);
  const min = minDate ? startOf(minDate) : null;

  const monthKey = focus.getFullYear() * 12 + focus.getMonth();
  const month = useMemo(() => new Date(Math.floor(monthKey / 12), monthKey % 12, 1), [monthKey]);
  const days = useMemo(() => {
    const first = new Date(month);
    first.setDate(1 - ((first.getDay() - weekStart + 7) % 7));
    return Array.from({ length: 42 }, (_, i) => addDays(first, i));
  }, [month, weekStart]);

  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(locale, o);
  const weekdays = useMemo(() => Array.from({ length: 7 }, (_, i) => fmt(addDays(new Date(2024, 0, 7 + weekStart), i), { weekday: "narrow" })), [locale, weekStart]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);

  // Keep keyboard focus on the focused day while the popover is open.
  useEffect(() => {
    if (open) grid.current?.querySelector<HTMLButtonElement>(`[data-day="${focus.toDateString()}"]`)?.focus({ preventScroll: true });
  }, [focus, open]);

  const disabled = (d: Date) => !!min && d < min;
  const choose = (d: Date) => {
    if (disabled(d)) return;
    setInner(d);
    onChange?.(d);
    setOpen(false);
    trigger.current?.focus();
  };
  const moveTo = (d: Date) => {
    setDir(d.getMonth() + d.getFullYear() * 12 - (focus.getMonth() + focus.getFullYear() * 12));
    setFocus(d);
  };
  const shiftMonth = (n: number) => moveTo(new Date(focus.getFullYear(), focus.getMonth() + n, Math.min(focus.getDate(), 28)));

  const onKey = (e: KeyboardEvent) => {
    const map: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in map) { e.preventDefault(); moveTo(addDays(focus, map[e.key])); }
    else if (e.key === "PageUp") { e.preventDefault(); shiftMonth(-1); }
    else if (e.key === "PageDown") { e.preventDefault(); shiftMonth(1); }
    else if (e.key === "Home") { e.preventDefault(); moveTo(addDays(focus, -((focus.getDay() - weekStart + 7) % 7))); }
    else if (e.key === "End") { e.preventDefault(); moveTo(addDays(focus, 6 - ((focus.getDay() - weekStart + 7) % 7))); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setOpen(false); trigger.current?.focus(); }
  };

  return (
    <div ref={root} className={cn("relative inline-block", className)}>
      <button
        ref={trigger}
        id={id}
        type="button"
        onClick={() => { setFocus(selected ?? today); setOpen((o) => !o); }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        aria-label={label && `${label}: ${selected ? fmt(selected, { dateStyle: "full" }) : placeholder}`}
        className="inline-flex h-10 min-w-56 items-center gap-2 rounded-xl border bg-background px-3 text-sm shadow-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className={cn("truncate", !selected && "text-muted-foreground")}>{selected ? fmt(selected, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : placeholder}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={panel}
            id={dialogId}
            role="dialog"
            aria-label="Choose a date"
            onKeyDown={onKey}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: "top left", ...pos }}
            className="fixed z-50 flex w-max overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-xl max-sm:w-[17.5rem] max-sm:flex-col"
          >
            <ul className="flex gap-1 border-b p-2 sm:flex-col sm:border-b-0 sm:border-r max-sm:overflow-x-auto" aria-label="Quick picks">
              {presets.map((p) => {
                const d = addDays(today, p.days);
                return (
                  <li key={p.label}>
                    <button
                      type="button"
                      onClick={() => choose(d)}
                      disabled={disabled(d)}
                      className={cn("w-full whitespace-nowrap rounded-lg px-3 py-1.5 text-left text-sm transition-colors hover:bg-accent disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", same(d, selected) && "bg-accent font-medium")}
                    >
                      {p.label}
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="w-[17.5rem] p-3">
              <div className="mb-2 flex items-center justify-between">
                <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month" className="grid size-8 place-items-center rounded-lg hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
                <p className="text-sm font-medium" aria-live="polite">{fmt(month, { month: "long", year: "numeric" })}</p>
                <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month" className="grid size-8 place-items-center rounded-lg hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-7 text-center text-[11px] text-muted-foreground" aria-hidden="true">
                {weekdays.map((w, i) => <span key={i} className="py-1">{w}</span>)}
              </div>
              <div className="relative overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                  <motion.div
                    key={month.getTime()}
                    ref={grid}
                    role="grid"
                    aria-label={fmt(month, { month: "long", year: "numeric" })}
                    custom={dir}
                    initial={reduce ? false : { opacity: 0, x: dir > 0 ? 24 : -24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir > 0 ? -24 : 24 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="grid grid-cols-7 gap-0.5"
                  >
                    {days.map((d) => {
                      const out = d.getMonth() !== month.getMonth();
                      const isSel = same(d, selected);
                      const isToday = same(d, today);
                      return (
                        <button
                          key={d.getTime()}
                          type="button"
                          role="gridcell"
                          data-day={d.toDateString()}
                          tabIndex={same(d, focus) ? 0 : -1}
                          aria-selected={isSel}
                          aria-label={fmt(d, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
                          disabled={disabled(d)}
                          onClick={() => choose(d)}
                          className={cn(
                            "relative grid aspect-square place-items-center rounded-lg text-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-30",
                            out && "text-muted-foreground/50",
                            !isSel && "hover:bg-accent",
                            isSel && "bg-primary font-semibold text-primary-foreground",
                          )}
                        >
                          {d.getDate()}
                          {isToday && !isSel && <span className="absolute bottom-1 size-1 rounded-full bg-primary" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>
              {selected && (
                <p className="mt-2 text-center text-xs text-muted-foreground">
                  {(() => {
                    const n = Math.round((startOf(selected).getTime() - today.getTime()) / DAY);
                    return n === 0 ? "Today" : n > 0 ? `In ${n} day${n === 1 ? "" : "s"}` : `${-n} day${n === -1 ? "" : "s"} ago`;
                  })()}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
