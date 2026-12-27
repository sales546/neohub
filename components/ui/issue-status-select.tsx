"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useAnchored } from "@/lib/use-anchored";
import { cn } from "@/lib/utils";

export interface IssueStatus {
  value: string;
  label: string;
  color: string;
  /** How full the mark is: 0 to 1. Leave it out for "not started", drawn as a dashed ring. */
  progress?: number;
  /** Ends the work: "done" draws a tick, "dropped" a cross. */
  end?: "done" | "dropped";
}

export const DEFAULT_STATUSES: IssueStatus[] = [
  { value: "backlog", label: "Backlog", color: "#8b8d98" },
  { value: "todo", label: "To do", color: "#8b8d98", progress: 0 },
  { value: "doing", label: "In progress", color: "#e0a100", progress: 0.5 },
  { value: "review", label: "In review", color: "#8a5cf0", progress: 0.75 },
  { value: "done", label: "Done", color: "#2f6fed", progress: 1, end: "done" },
  { value: "dropped", label: "Cancelled", color: "#8b8d98", progress: 1, end: "dropped" },
];

/** The round mark of a status. It fills like a pie, then closes with a tick or a cross. */
export function StatusMark({ status, className }: { status: IssueStatus; className?: string }) {
  const reduce = useReducedMotion();
  const t = reduce ? { duration: 0 } : { duration: 0.35, ease: "easeInOut" as const };
  const r = 3.1;
  const round = 2 * Math.PI * r;
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={cn("size-4 shrink-0 -rotate-90", className)} fill="none">
      <motion.circle cx="8" cy="8" r="6.6" strokeWidth="1.7" initial={false} animate={{ stroke: status.color }} transition={t} strokeDasharray={status.progress === undefined ? "1.9 2.25" : undefined} />
      <motion.circle cx="8" cy="8" r={r} strokeWidth={r * 2} strokeDasharray={round} initial={false} animate={{ stroke: status.color, strokeDashoffset: round * (1 - (status.progress ?? 0)), scale: status.end ? 1.25 : 1 }} transition={t} />
      <g transform="rotate(90 8 8)" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <motion.path d="m5.2 8.2 2 2 3.8-4.2" initial={false} animate={{ pathLength: status.end === "done" ? 1 : 0, opacity: status.end === "done" ? 1 : 0 }} transition={{ ...t, delay: status.end && !reduce ? 0.15 : 0 }} />
        <motion.path d="m5.9 5.9 4.2 4.2M10.1 5.9l-4.2 4.2" initial={false} animate={{ pathLength: status.end === "dropped" ? 1 : 0, opacity: status.end === "dropped" ? 1 : 0 }} transition={{ ...t, delay: status.end && !reduce ? 0.15 : 0 }} />
      </g>
    </svg>
  );
}

export interface IssueStatusSelectProps {
  /** What the status belongs to, for screen readers. */
  label: string;
  statuses?: IssueStatus[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Only the mark, without the name, for dense lists. */
  compact?: boolean;
  className?: string;
}

/**
 * A status picker for tasks. The mark fills up as the work moves on, and every status has a number
 * key while the list is open: press 5 and it is done.
 */
export default function IssueStatusSelect({ label, statuses = DEFAULT_STATUSES, value: outer, defaultValue, onValueChange, compact = false, className }: IssueStatusSelectProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState(defaultValue ?? statuses[0].value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const pos = useAnchored(open, root, list, setOpen);
  const value = outer ?? inner;
  const at = Math.max(0, statuses.findIndex((s) => s.value === value));
  const now = statuses[at];

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const pick = (i: number) => {
    if (outer === undefined) setInner(statuses[i].value);
    onValueChange?.(statuses[i].value);
    setOpen(false);
  };
  const show = () => {
    setActive(at);
    setOpen(true);
  };
  const onKey = (e: KeyboardEvent) => {
    const n = statuses.length;
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        show();
      }
      return;
    }
    const step = { ArrowDown: (active + 1) % n, ArrowUp: (active - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (step !== undefined) {
      e.preventDefault();
      setActive(step);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
    } else if (statuses[+e.key - 1]) {
      e.preventDefault();
      pick(+e.key - 1);
    }
  };

  return (
    <div ref={root} className={cn("relative inline-block text-left", open && "z-[45]", className)}>
      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-o${active}` : undefined}
        aria-label={`${label}: ${now.label}`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
        className={cn("inline-flex items-center gap-2 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", compact ? "size-9 justify-center hover:bg-accent" : "h-9 border bg-background px-3 hover:bg-accent")}
      >
        <StatusMark status={now} />
        {!compact && <span>{now.label}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            ref={list}
            id={`${id}-list`}
            role="listbox"
            aria-label={label}
            initial={reduce ? false : { opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.13 }}
            style={pos}
            className="fixed w-56 origin-top-left rounded-xl border bg-popover p-1 shadow-xl shadow-black/10"
          >
            {statuses.map((s, i) => (
              <li
                key={s.value}
                id={`${id}-o${i}`}
                role="option"
                aria-selected={i === at}
                onPointerMove={() => setActive(i)}
                onClick={() => pick(i)}
                className={cn("flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-sm", i === active && "bg-accent", i === at && "font-semibold")}
              >
                <StatusMark status={s} />
                <span className="flex-1">{s.label}</span>
                <kbd className="font-sans text-xs tabular-nums text-muted-foreground">{i + 1}</kbd>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
