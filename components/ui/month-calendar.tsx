"use client";

/** A month of events, the picked day's agenda beside it, and what comes next. Arrow keys move through the days. */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardTitle, Highlight } from "@/components/ui/dashboard-blocks";
import { E_IN, E_OUT, cardV } from "@/lib/dashboard-motion";
import { iso, parseIso } from "@/lib/dates";

export interface CalendarEvent {
  id: string;
  /** Day, as "2026-12-27". */
  date: string;
  /** Times, as "14:00". */
  from: string;
  to: string;
  title: string;
  kind: string;
  /** Shown under the title in the agenda. */
  extra?: ReactNode;
}

export interface MonthCalendarProps {
  events: CalendarEvent[];
  /** Every kind of event: its name and its colour class (fy-k-meeting, fy-k-team, fy-k-review, fy-k-deadline, fy-k-social). */
  kinds: Record<string, { label: string; tone: string }>;
  /** The picked day, as "2026-12-27". */
  value: string;
  onChange: (day: string) => void;
  today: Date;
  /** 0 for Sunday, 1 for Monday. */
  weekStart?: 0 | 1;
  /** Marks and filters the coming events; lower case. */
  q?: string;
  empty?: string;
}

const fmtMonth = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const fmtDow = new Intl.DateTimeFormat("en-US", { weekday: "long" });
const fmtDowShort = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const fmtDayLong = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" });
const fmtFull = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const fmtMon = new Intl.DateTimeFormat("en-US", { month: "short" });
const dayOffset = (base: Date, n: number) => {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
};
const ampm = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

export default function MonthCalendar({ events, kinds, value: sel, onChange, today, weekStart = 1, q = "", empty = "Nothing scheduled." }: MonthCalendarProps) {
  const todayIso = iso(today);
  const mKey = sel.slice(0, 7);
  const month = parseIso(`${mKey}-01`);
  // which way the month slides; worked out when the picked day lands in another one
  const [shown, setShown] = useState({ mKey, dir: 1 });
  if (shown.mKey !== mKey) setShown({ mKey, dir: mKey > shown.mKey ? 1 : -1 });
  const { dir } = shown;
  const [focusSel, setFocusSel] = useState(false);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const byDay = useMemo(() => {
    const m: Record<string, CalendarEvent[]> = {};
    for (const e of events) (m[e.date] ??= []).push(e);
    for (const l of Object.values(m)) l.sort((a, b) => a.from.localeCompare(b.from));
    return m;
  }, [events]);

  const lead = (month.getDay() - weekStart + 7) % 7;
  const dim = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const total = Math.ceil((lead + dim) / 7) * 7;
  const cells = Array.from({ length: total }, (_, i) => new Date(month.getFullYear(), month.getMonth(), 1 - lead + i, 12));

  const step = (n: number) => {
    const s = parseIso(sel);
    const last = new Date(month.getFullYear(), month.getMonth() + n + 1, 0).getDate();
    onChange(iso(new Date(month.getFullYear(), month.getMonth() + n, Math.min(s.getDate(), last), 12)));
  };

  useEffect(() => {
    if (!focusSel) return;
    const t = window.setTimeout(() => {
      gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${sel}"]`)?.focus();
      setFocusSel(false);
    }, 30);
    return () => window.clearTimeout(t);
  }, [focusSel, sel, mKey]);

  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const n = moves[e.key];
    if (n === undefined) return;
    e.preventDefault();
    onChange(iso(dayOffset(parseIso(sel), n)));
    setFocusSel(true);
  };

  const selDate = parseIso(sel);
  const agenda = byDay[sel] ?? [];
  const upcoming = events
    .filter((e) => e.date >= todayIso && (!q || e.title.toLowerCase().includes(q)))
    .sort((a, b) => a.date.localeCompare(b.date) || a.from.localeCompare(b.from))
    .slice(0, 5);
  const dow = Array.from({ length: 7 }, (_, i) => fmtDowShort.format(new Date(2026, 0, 4 + weekStart + i)));

  return (
    <div className="fy-cal">
      <Card area="month" className="flex flex-col" label="Month">
        <div className="flex items-center justify-between gap-3">
          <h2 aria-live="polite" className="text-[22px] font-semibold tracking-[-0.03em]">
            {fmtMonth.format(month)}
          </h2>
          <div className="flex gap-2">
            <button type="button" aria-label="Previous month" onClick={() => step(-1)} className="fy-focus grid h-10 w-10 place-items-center rounded-full bg-muted transition-colors hover:bg-[var(--fy-soft)]">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" aria-label="Next month" onClick={() => step(1)} className="fy-focus grid h-10 w-10 place-items-center rounded-full bg-muted transition-colors hover:bg-[var(--fy-soft)]">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div aria-hidden="true" className="mb-2 mt-4 grid grid-cols-7 gap-1 md:gap-1.5">
          {dow.map((d) => (
            <span key={d} className="text-center text-xs font-semibold uppercase tracking-[0.06em] text-[var(--fy-faint)]">
              {d}
            </span>
          ))}
        </div>
        <div className="flex-1 overflow-hidden rounded-[14px]">
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div
              key={mKey}
              ref={gridRef}
              custom={dir}
              variants={{
                enter: (d: number) => ({ x: `${d * 6}%`, opacity: 0 }),
                center: { x: "0%", opacity: 1, transition: { duration: 0.45, ease: E_OUT } },
                out: (d: number) => ({ x: `${-d * 6}%`, opacity: 0, transition: { duration: 0.2, ease: E_IN } }),
              }}
              initial="enter"
              animate="center"
              exit="out"
              onKeyDown={onKey}
              className="grid h-full auto-rows-[52px] grid-cols-7 gap-1 md:auto-rows-[minmax(84px,1fr)] md:gap-1.5"
            >
              {cells.map((d) => {
                const k = iso(d);
                const evts = byDay[k] ?? [];
                const out = d.getMonth() !== month.getMonth();
                const isToday = k === todayIso;
                const on = k === sel;
                return (
                  <button
                    key={k}
                    type="button"
                    data-date={k}
                    aria-pressed={on}
                    tabIndex={on ? 0 : -1}
                    aria-label={`${fmtFull.format(d)}${isToday ? ", today" : ""}, ${evts.length ? `${evts.length} event${evts.length > 1 ? "s" : ""}` : "no events"}`}
                    onClick={() => onChange(k)}
                    className={`fy-focus relative flex min-w-0 flex-col items-center gap-[3px] rounded-[12px] p-1 text-left transition-[background-color,box-shadow] duration-200 md:items-start md:gap-1.5 md:rounded-[14px] md:p-2 ${
                      on ? "bg-card shadow-[inset_0_0_0_2px_var(--fy-600)]" : out ? "bg-transparent hover:bg-[var(--fy-soft)]" : "bg-muted hover:bg-[var(--fy-soft)]"
                    }`}
                  >
                    <motion.span
                      key={on ? "on" : "off"}
                      aria-hidden="true"
                      initial={on ? { scale: 0.7 } : false}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", bounce: 0, duration: 0.45 }}
                      className={`grid h-7 w-7 place-items-center rounded-full text-[13px] font-semibold md:h-[30px] md:w-[30px] md:text-sm ${isToday ? "bg-[var(--fy-700)] text-[#f2f8f4]" : out ? "text-[var(--fy-faint)] opacity-60" : ""}`}
                    >
                      {d.getDate()}
                    </motion.span>
                    <span aria-hidden="true" className="flex flex-wrap gap-1 md:hidden">
                      {evts.slice(0, 3).map((e, i) => (
                        <span key={i} className={`h-[7px] w-[7px] rounded-full bg-[var(--c)] ${kinds[e.kind].tone}`} />
                      ))}
                    </span>
                    <span aria-hidden="true" className="hidden w-full min-w-0 flex-col gap-1 md:flex">
                      {evts.slice(0, 2).map((e, i) => (
                        <span key={i} className={`fy-evt block max-w-full truncate rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${kinds[e.kind].tone}`}>
                          {e.title}
                        </span>
                      ))}
                      {evts.length > 2 ? <span className="px-1.5 text-[11px] font-semibold text-muted-foreground">+{evts.length - 2} more</span> : null}
                    </span>
                  </button>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-[18px] gap-y-1.5 text-[13px] text-muted-foreground">
          {Object.keys(kinds).map((k) => (
            <li key={k} className="inline-flex items-center gap-[7px]">
              <span aria-hidden="true" className={`h-2 w-2 rounded-full bg-[var(--c)] ${kinds[k].tone}`} />
              {kinds[k].label}
            </li>
          ))}
        </ul>
      </Card>

      <motion.section variants={cardV} style={{ gridArea: "agenda" }} aria-labelledby="fy-agenda-h" className="min-w-0 rounded-[20px] bg-card p-[18px] shadow-[var(--fy-shadow)] sm:p-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={sel} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }} transition={{ duration: 0.4, ease: E_OUT }}>
            <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--fy-text)]">
              {fmtDow.format(selDate)}
              {sel === todayIso ? " · Today" : ""}
            </p>
            <h2 id="fy-agenda-h" className="mt-0.5 text-[28px] font-semibold tracking-[-0.035em]">
              {fmtDayLong.format(selDate)}
            </h2>
            {agenda.length ? (
              <ol className="mt-4 grid gap-2.5">
                {agenda.map((e, i) => (
                  <motion.li
                    key={e.id}
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.45, ease: E_OUT, delay: 0.06 + i * 0.05 }}
                    className={`fy-agenda grid grid-cols-[64px_1fr] gap-3 rounded-[14px] bg-muted p-3 ${kinds[e.kind].tone}`}
                  >
                    <span className="text-[12.5px] font-semibold leading-[1.4] text-muted-foreground">
                      {ampm(e.from)}
                      <small className="block font-medium text-[var(--fy-faint)]">{ampm(e.to)}</small>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14.5px] font-semibold leading-[1.3]">{e.title}</span>
                      <span className="mt-0.5 block text-xs font-semibold text-[var(--c)]">{kinds[e.kind].label}</span>
                      {e.extra ? <span className="mt-2 block">{e.extra}</span> : null}
                    </span>
                  </motion.li>
                ))}
              </ol>
            ) : (
              <p className="mt-4 text-[13.5px] text-[var(--fy-faint)]">{empty}</p>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.section>

      <motion.section variants={cardV} style={{ gridArea: "next" }} aria-labelledby="fy-next-h" className="min-w-0 rounded-[20px] bg-card p-[18px] shadow-[var(--fy-shadow)] sm:p-5">
        <CardTitle id="fy-next-h">Coming up</CardTitle>
        <ol className="mt-3 grid gap-1">
          {upcoming.map((e) => {
            const d = parseIso(e.date);
            const k = e.date;
            return (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => onChange(k)}
                  aria-pressed={k === sel}
                  className={`fy-focus flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-muted ${k === sel ? "bg-muted" : ""}`}
                >
                  <span className="grid h-[46px] w-[46px] flex-none place-items-center content-center rounded-xl bg-[var(--fy-soft)] leading-none text-[var(--fy-text)]">
                    <b className="text-[17px]">{d.getDate()}</b>
                    <small className="text-[10.5px] font-semibold uppercase">{fmtMon.format(d)}</small>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">
                      <Highlight text={e.title} q={q} />
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {k === todayIso ? "Today" : k === iso(dayOffset(today, 1)) ? "Tomorrow" : fmtDowShort.format(d)} · {ampm(e.from)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
          {upcoming.length === 0 ? <li className="p-2 text-[13.5px] text-[var(--fy-faint)]">{q ? "No upcoming events match your search." : "Nothing coming up."}</li> : null}
        </ol>
      </motion.section>
    </div>
  );
}
