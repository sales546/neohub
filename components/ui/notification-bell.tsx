"use client";

/** The bell in the top bar, with its red dot and the list that drops out of it. */
import { useEffect, useRef, useState, type ElementType, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell } from "lucide-react";
import { E_OUT } from "@/lib/dashboard-motion";

export interface BellNote {
  id: string;
  text: ReactNode;
  /** For example "5m ago". */
  when: string;
  unread?: boolean;
  /** A picture or icon in front of the text. */
  icon?: ReactNode;
  /** Makes the line a link. */
  href?: string;
}

export interface NotificationBellProps {
  notes: BellNote[];
  title?: string;
  empty?: string;
  /** Shown under the list, for example a link to all of them. */
  footer?: ReactNode;
  linkAs?: ElementType;
  /** "Mark all read". Left out: no such button. */
  onRead?: () => void;
  onOpen?: (note: BellNote) => void;
}

function Tray({ notes, title, empty, footer, linkAs: Link = "a", onRead, onOpen, onClose, bellRef }: NotificationBellProps & { onClose: () => void; bellRef: RefObject<HTMLButtonElement | null> }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node) && !bellRef.current?.contains(e.target as Node)) onClose();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        bellRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [onClose, bellRef]);
  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-label={title}
      initial={{ opacity: 0, scale: 0.92, y: -8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: -4, transition: { duration: 0.15 } }}
      transition={{ type: "spring", bounce: 0, duration: 0.45 }}
      className="fixed inset-x-3 top-[76px] z-50 origin-top-right rounded-[20px] bg-card p-4 shadow-[var(--fy-pop)] sm:absolute sm:inset-x-auto sm:right-[-8px] sm:top-[calc(100%+12px)] sm:w-[360px]"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <p className="font-semibold">{title}</p>
        {onRead && notes.some((n) => n.unread) ? (
          <button type="button" onClick={onRead} className="fy-focus rounded-md text-[13.5px] font-semibold text-[var(--fy-text)] hover:underline hover:underline-offset-[3px]">
            Mark all read
          </button>
        ) : null}
      </div>
      <ul className="fy-scroll grid max-h-[min(420px,60dvh)] gap-1 overflow-y-auto overscroll-contain">
        {notes.map((n, i) => {
          const Comp: ElementType = n.href ? Link : "button";
          return (
            <motion.li key={n.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 + i * 0.04, duration: 0.3, ease: E_OUT }}>
              <Comp
                {...(n.href ? { href: n.href } : { type: "button" })}
                onClick={() => {
                  onOpen?.(n);
                  onClose();
                }}
                className={`fy-focus flex w-full items-start gap-3 rounded-[14px] p-2.5 text-left text-[13.5px] leading-[1.4] text-muted-foreground transition-colors hover:bg-muted ${n.unread ? "bg-[var(--fy-soft)]" : ""}`}
              >
                {n.icon}
                <span className="min-w-0">
                  {n.text}
                  <span className="mt-0.5 block text-xs text-[var(--fy-faint)]">{n.when}</span>
                </span>
              </Comp>
            </motion.li>
          );
        })}
      </ul>
      {notes.length ? null : <p className="px-2.5 py-5 text-center text-[13.5px] text-[var(--fy-faint)]">{empty}</p>}
      {footer}
    </motion.div>
  );
}

export default function NotificationBell({ title = "Notifications", empty = "You are all caught up.", ...props }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const bellRef = useRef<HTMLButtonElement | null>(null);
  const unread = props.notes.filter((n) => n.unread).length;
  return (
    <div className="sm:relative">
      <motion.button
        ref={bellRef}
        type="button"
        whileHover={{ y: -2 }}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={unread ? `${title}, ${unread} new` : title}
        className="fy-focus relative grid h-11 w-11 place-items-center rounded-full bg-card sm:h-12 sm:w-12"
      >
        <Bell className="h-5 w-5" strokeWidth={1.8} />
        <AnimatePresence>
          {unread ? (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              aria-hidden="true"
              className="absolute right-[11px] top-[10px] h-2 w-2 rounded-full bg-[var(--fy-rose)] shadow-[0_0_0_2px_var(--card)] sm:right-[13px] sm:top-3"
            />
          ) : null}
        </AnimatePresence>
      </motion.button>
      <AnimatePresence>{open ? <Tray {...props} title={title} empty={empty} bellRef={bellRef} onClose={() => setOpen(false)} /> : null}</AnimatePresence>
    </div>
  );
}
