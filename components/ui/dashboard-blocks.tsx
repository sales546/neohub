"use client";

/** The small parts every page is built from: page title, cards, number cards, tabs, chips, switches. */
import { useEffect, useId, useRef, useState, type ElementType, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { ArrowUpRight, Check, ChevronUp, X, type LucideIcon } from "lucide-react";
import PulseLoadingButton from "@/components/ui/pulse-loading-button";
import { E_OUT, E_P4, cardV, fileV, viewV } from "@/lib/dashboard-motion";

export interface Person {
  id: string;
  name: string;
  tint: string;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="3.5" width="25" height="25" rx="8.5" />
      <path d="M16 23.5v-9" />
      <path d="M16 16c0-4.2 2.9-6.9 7-6.9 0 4.2-2.9 6.9-7 6.9Z" />
      <path d="M16 19c0-3.3-2.3-5.4-5.6-5.4 0 3.3 2.3 5.4 5.6 5.4Z" />
    </svg>
  );
}

export function Avatar({ name, tint, size = 44, ring }: { name: string; tint: string; size?: number; ring?: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid flex-none place-items-center rounded-full font-semibold tracking-[0.02em] text-[rgb(19_26_21/0.78)]"
      style={{ width: size, height: size, background: tint, fontSize: Math.round(size * 0.31), boxShadow: ring ? `0 0 0 2px ${ring}` : undefined }}
    >
      {initials(name)}
    </span>
  );
}

export function Stack({ ids, people, ring = "var(--card)", size = 30 }: { ids: string[]; people: Person[]; ring?: string; size?: number }) {
  return (
    <span className="flex">
      {ids.map((id, i) => {
        const p = people.find((x) => x.id === id);
        if (!p) return null;
        return (
          <span key={id} className={i ? "-ml-[5px]" : ""}>
            <Avatar name={p.name} tint={p.tint} size={size} ring={ring} />
          </span>
        );
      })}
    </span>
  );
}

export function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

/** Pulled a quarter of the way toward the pointer, like the template's primary buttons. */
function useMagnet() {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 260, damping: 26, mass: 0.6 });
  const y = useSpring(my, { stiffness: 260, damping: 26, mass: 0.6 });
  return {
    style: { x, y },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      if (reduce || e.pointerType !== "mouse") return;
      const r = e.currentTarget.getBoundingClientRect();
      mx.set((e.clientX - r.left - r.width / 2) * 0.25);
      my.set((e.clientY - r.top - r.height / 2) * 0.3);
    },
    onPointerLeave: () => {
      mx.set(0);
      my.set(0);
    },
  };
}

export function Magnetic({ children, className = "", onClick, label }: { children: ReactNode; className?: string; onClick: () => void; label?: string }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      onClick={onClick}
      {...useMagnet()}
      className={`fy-focus inline-flex h-12 items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-6 text-[15px] font-medium transition-[background-color,box-shadow,color] duration-200 ${className}`}
    >
      {children}
    </motion.button>
  );
}

/** The same pull for a button or link the project already has. */
export function Magnet({ children }: { children: ReactNode }) {
  return (
    <motion.span {...useMagnet()} className="inline-flex [&>*]:flex-1">
      {children}
    </motion.span>
  );
}

/** Wrap a page in this and its title, cards and rows come in one after the other. */
export function View({ children, className }: { children: ReactNode; className?: string }) {
  // parts that turn up later (a new button after a save) show at once; "hidden" would leave them invisible
  const [entered, setEntered] = useState(false);
  return (
    <motion.div data-view variants={viewV} initial={entered ? false : "hidden"} animate="show" onAnimationStart={() => setEntered(true)} className={className}>
      {children}
    </motion.div>
  );
}

export function RiseTitle({ text, id }: { text: string; id?: string }) {
  const words = text.split(" ");
  let n = 0;
  return (
    <h1 id={id} aria-label={text} className="text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[34px] xl:text-[38px]">
      {words.map((w, wi) => (
        <span key={wi}>
          {wi > 0 ? " " : null}
          <span aria-hidden="true" className="-mb-[0.08em] inline-block overflow-hidden pb-[0.08em] align-top">
            {[...w].map((c, ci) => {
              const i = n++;
              return (
                <motion.span key={ci} className="inline-block" initial={{ y: "115%" }} animate={{ y: "0%" }} transition={{ duration: 0.85, ease: E_P4, delay: 0.05 + i * 0.024 }}>
                  {c}
                </motion.span>
              );
            })}
          </span>
        </span>
      ))}
    </h1>
  );
}

export function ViewHead({ title, sub, id, children }: { title: string; sub?: ReactNode; id?: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-1 sm:mb-6 sm:px-0">
      <div>
        <RiseTitle text={title} id={id} />
        {sub ? (
          <motion.p variants={fileV} className="mt-1.5 text-muted-foreground">
            {sub}
          </motion.p>
        ) : null}
      </div>
      {children ? (
        <motion.div variants={fileV} data-slot="page-actions" className="flex w-full flex-wrap gap-3 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">
          {children}
        </motion.div>
      ) : null}
    </div>
  );
}

export function useCountUp(to: number, { duration = 1.4, delay = 0.4 }: { duration?: number; delay?: number } = {}) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  const cur = useRef(reduce ? to : 0);
  const first = useRef(true);
  useEffect(() => {
    if (reduce) {
      cur.current = to;
      return;
    }
    const c = animate(cur.current, to, {
      duration,
      delay: first.current ? delay : 0,
      ease: E_OUT,
      onUpdate: (x) => {
        cur.current = x;
        setV(x);
      },
    });
    first.current = false;
    return () => c.stop();
  }, [to, reduce, duration, delay]);
  return reduce ? to : v;
}

/** `format` is what Intl.NumberFormat takes, for example { style: "currency", currency: "INR" }. */
export function CountUp({ value, suffix = "", format, locale = "en-US" }: { value: number; suffix?: string; format?: Intl.NumberFormatOptions; locale?: string }) {
  const v = useCountUp(value);
  // whole numbers on the way up; the last step shows the exact value
  const shown = v === value ? value : Math.round(v);
  return (
    <>
      {format ? shown.toLocaleString(locale, format) : Number.isInteger(value) ? Math.round(v) : shown}
      {suffix}
    </>
  );
}

export function Card({ children, className = "", area, label, lift, as = "section" }: { children: ReactNode; className?: string; area?: string; label?: string; lift?: boolean; as?: "section" | "article" }) {
  const Comp = as === "article" ? motion.article : motion.section;
  return (
    <Comp
      variants={cardV}
      aria-label={label}
      whileHover={lift ? { y: -4, transition: { duration: 0.45, ease: E_OUT } } : undefined}
      style={area ? { gridArea: area } : undefined}
      className={`relative min-w-0 rounded-[20px] bg-card p-[18px] shadow-[var(--fy-shadow)] sm:p-5 ${className}`}
    >
      {children}
    </Comp>
  );
}

export function CardTitle({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="text-[18px] font-medium tracking-[-0.02em]">
      {children}
    </h2>
  );
}

export function RemoveButton({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <PulseLoadingButton variant="ghost" size="icon" aria-label={`Remove ${name}`} onClick={onClick} className="ml-auto size-8 rounded-full text-[var(--fy-faint)] hover:bg-[var(--fy-rose-bg)] hover:text-[var(--fy-rose)]">
      <X />
    </PulseLoadingButton>
  );
}

/** Matches the MC2 select and date picker to the text fields next to them. */
export const FIELD_CLS =
  "w-full max-w-none [&>button]:h-12 [&>button]:w-full [&>button]:bg-muted [&>button]:text-[15px] [&>button]:text-foreground [&>button]:shadow-none [&>span]:text-[13.5px] [&>span]:text-muted-foreground";
export const asOptions = (list: string[]) => list.map((o) => ({ value: o, label: o }));

export function Chip({ children, onClick, icon: Icon }: { children: ReactNode; onClick: () => void; icon: LucideIcon }) {
  return (
    <button type="button" onClick={onClick} className="fy-chip fy-focus inline-flex h-9 flex-none items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-medium transition-colors">
      <Icon className="h-[15px] w-[15px]" strokeWidth={2} />
      {children}
    </button>
  );
}

/** Tabs with a pill that slides to the open one. Options with an address become links (`linkAs` is the router's link). */
export function Seg<T extends string>({ options, value, onChange, label, id, linkAs: Link = "a" }: { options: { id: T; label: string; href?: string }[]; value: T; onChange: (v: T) => void; label: string; id: string; linkAs?: ElementType }) {
  return (
    <div role="group" aria-label={label} className="fy-noscroll relative inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full bg-card p-[5px] shadow-[var(--fy-shadow)]">
      {options.map((o) => {
        const on = o.id === value;
        const Comp: ElementType = o.href ? Link : "button";
        return (
          <Comp
            key={o.id}
            {...(o.href ? { href: o.href, "aria-current": on ? "page" : undefined } : { type: "button", "aria-pressed": on })}
            onClick={(e: ReactMouseEvent) => {
              // a click that opens a new tab leaves this page as it is
              if (!o.href || !(e.metaKey || e.ctrlKey || e.shiftKey)) onChange(o.id);
            }}
            className={`fy-focus-in relative inline-flex h-10 flex-none items-center whitespace-nowrap rounded-full px-[18px] text-sm font-medium transition-colors duration-200 ${on ? "text-[#f2f8f4]" : "text-muted-foreground hover:text-foreground"}`}
          >
            {on ? <motion.span layoutId={`${id}-pill`} className="fy-primary absolute inset-0 rounded-full" transition={{ type: "spring", bounce: 0, duration: 0.45 }} /> : null}
            <span className="relative">{o.label}</span>
          </Comp>
        );
      })}
    </div>
  );
}

export interface StatCardProps {
  title: string;
  /** A number counts up; text is shown as it is. */
  value: number | string;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  note?: string;
  trend?: number;
  hero?: boolean;
  area?: string;
  /** Where the arrow goes: a function, or an address with the router's link in `linkAs`. Neither: no arrow. */
  onOpen?: () => void;
  href?: string;
  linkAs?: ElementType;
  openLabel?: string;
}

export function StatCard({ title, value, format, locale = "en-US", note, trend, hero, area, onOpen, href, linkAs: Link = "a", openLabel = `Open ${title}` }: StatCardProps) {
  const Comp: ElementType = href ? Link : "button";
  const long = (typeof value === "string" ? value : format ? value.toLocaleString(locale, format) : String(value)).length;
  return (
    <Card as="article" area={area} lift className={`flex min-h-[150px] flex-col xl:min-h-[164px] ${hero ? "fy-hero" : ""}`}>
      <div className="flex items-start justify-between gap-2.5">
        <h2 className="text-[14.5px] font-medium tracking-[-0.015em] sm:text-[16.5px]">{title}</h2>
        {href || onOpen ? (
          <Comp
            {...(href ? { href } : { type: "button", onClick: onOpen })}
            aria-label={openLabel}
            className={`fy-focus grid h-[30px] w-[30px] flex-none place-items-center rounded-full transition-[transform,background-color,color] duration-300 [transition-timing-function:cubic-bezier(.22,1,.36,1)] hover:rotate-45 sm:h-[38px] sm:w-[38px] ${
              hero ? "bg-[#f1f8f3] text-[var(--fy-950)] hover:bg-[var(--fy-400)]" : "shadow-[inset_0_0_0_1.5px_currentColor] hover:bg-foreground hover:text-card"
            }`}
          >
            <ArrowUpRight className="h-4 w-4 sm:h-5 sm:w-5" />
          </Comp>
        ) : null}
      </div>
      {/* long amounts step down in size so they stay on one line */}
      <p className={`mb-2 mt-auto whitespace-nowrap pt-3 font-semibold leading-none tracking-[-0.04em] ${long > 9 ? "text-[24px] sm:text-[30px]" : long > 5 ? "text-[30px] sm:text-[38px]" : "text-[40px] sm:text-[48px]"}`}>
        {typeof value === "number" ? <CountUp value={value} format={format} locale={locale} /> : value}
      </p>
      <p className={`flex min-h-[1.45em] items-center gap-2 text-[11.5px] sm:text-[13px] ${hero ? "text-[color-mix(in_oklab,var(--fy-400)_45%,#fff)]" : trend === undefined ? "text-[var(--fy-text)]" : "text-muted-foreground"}`}>
        {trend !== undefined ? (
          <span className="inline-flex items-center gap-px rounded-[5px] px-1 text-[10.5px] leading-4 shadow-[inset_0_0_0_1px_currentColor]">
            {trend}
            <ChevronUp className="h-2.5 w-2.5" strokeWidth={2.6} />
          </span>
        ) : null}
        {note}
      </p>
    </Card>
  );
}

/** What a page shows for the moment its data is on the way: title, number cards and a list, in outline. */
export function PageSkeleton() {
  const bar = "animate-pulse rounded-full bg-[color-mix(in_srgb,var(--fy-hatch)_22%,transparent)]";
  return (
    <div role="status" className="fy-skeleton">
      <span className="sr-only">Loading…</span>
      <div aria-hidden="true" className="grid gap-5 sm:gap-6">
        <div className="grid gap-3 px-1 sm:px-0">
          <div className={`h-9 w-56 ${bar}`} />
          <div className={`h-4 w-80 max-w-full ${bar}`} />
        </div>
        <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex min-h-[150px] flex-col rounded-[20px] bg-card p-5 shadow-[var(--fy-shadow)]">
              <div className={`h-4 w-24 ${bar}`} />
              <div className={`mt-auto h-9 w-20 ${bar}`} />
            </div>
          ))}
        </div>
        <div className="grid gap-5 rounded-[20px] bg-card p-5 shadow-[var(--fy-shadow)]">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className={`h-4 ${bar}`} style={{ width: `${92 - i * 9}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

interface RadioOpt<T extends string> {
  id: T;
  label: string;
  hex?: string;
  icon?: LucideIcon;
}

export function Radios<T extends string>({ label, options, value, onChange }: { label: string; options: RadioOpt<T>[]; value: string; onChange: (v: T) => void }) {
  const gid = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = options.findIndex((o) => o.id.toLowerCase() === value.toLowerCase());
  const onKey = (e: ReactKeyboardEvent<HTMLButtonElement>, i: number) => {
    const steps: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    const n = steps[e.key];
    const j = n !== undefined ? (i + n + options.length) % options.length : e.key === "Home" ? 0 : e.key === "End" ? options.length - 1 : -1;
    if (j < 0) return;
    e.preventDefault();
    onChange(options[j].id);
    refs.current[j]?.focus();
  };
  return (
    <div>
      <p id={gid} className="text-[13.5px] font-semibold text-muted-foreground">
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={gid} className="mt-3 flex flex-wrap gap-2.5">
        {options.map((o, i) => {
          const on = i === idx;
          const Icon = o.icon;
          return (
            <button
              key={o.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on || (idx < 0 && i === 0) ? 0 : -1}
              onClick={() => onChange(o.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={`fy-focus inline-flex h-11 items-center gap-2.5 rounded-full ${o.hex || o.icon ? "pl-2 pr-4" : "px-5"} text-[14.5px] font-medium transition-[background-color,box-shadow,color] duration-300 ${
                on ? "bg-[var(--fy-soft)] text-foreground shadow-[inset_0_0_0_2px_var(--fy-600)]" : "bg-muted text-muted-foreground shadow-[inset_0_0_0_1.5px_var(--border)] hover:text-foreground"
              }`}
            >
              {o.hex ? (
                <span className="relative grid h-7 w-7 flex-none place-items-center rounded-full text-white" style={{ background: o.hex }}>
                  <AnimatePresence initial={false}>
                    {on ? (
                      <motion.span key="c" initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={{ duration: 0.35, ease: E_OUT }} className="grid">
                        <Check className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
                      </motion.span>
                    ) : null}
                  </AnimatePresence>
                </span>
              ) : Icon ? (
                <span className={`grid h-7 w-7 flex-none place-items-center rounded-full transition-colors duration-300 ${on ? "fy-primary" : "bg-card"}`}>
                  <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                </span>
              ) : null}
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Switch({ on, label, desc, onToggle }: { on: boolean; label: string; desc: string; onToggle: () => void }) {
  const id = useId();
  return (
    <li className="flex items-center justify-between gap-4 py-4 first:pt-1 last:pb-1">
      <div className="min-w-0">
        <p id={`${id}-t`} className="text-[15px] font-semibold">
          {label}
        </p>
        <p id={`${id}-d`} className="mt-0.5 text-[13.5px] text-muted-foreground">
          {desc}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={`${id}-t`}
        aria-describedby={`${id}-d`}
        onClick={onToggle}
        className={`fy-focus relative h-8 w-[52px] flex-none rounded-full transition-[background-color,box-shadow] duration-300 ${on ? "bg-[var(--fy-700)]" : "bg-[var(--border)] shadow-[inset_0_0_0_1.5px_var(--fy-hatch)]"}`}
      >
        <motion.span
          aria-hidden="true"
          className="absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)]"
          initial={false}
          animate={{ x: on ? 20 : 0 }}
          transition={{ duration: 0.35, ease: E_OUT }}
        />
      </button>
    </li>
  );
}
