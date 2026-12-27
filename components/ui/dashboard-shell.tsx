"use client";

/** The frame around every page: sidebar, top bar, phone menu, toasts. Give it a menu and put any page inside. */
import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type ElementType, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import { AnimatePresence, MotionConfig, motion, useAnimate, useReducedMotion } from "motion/react";
import { Ellipsis, Moon, Search, Sun, X, type LucideIcon } from "lucide-react";
import { Avatar, Logo } from "@/components/ui/dashboard-blocks";
import StackedPulseToasts from "@/components/ui/stacked-pulse-toasts";
import { E_INOUT, E_OUT } from "@/lib/dashboard-motion";
import "./dashboard-theme.css";

export interface ShellNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  /** With an address the item is a real link; without one it only calls onNavigate. */
  href?: string;
  badge?: string | number;
}

export interface ShellNavGroup {
  id: string;
  label: string;
  items: ShellNavItem[];
}

export interface DashboardShellProps {
  /** Shown next to the logo, and read out as the logo's name on phones. */
  name: string;
  /** Replaces the logo and name, for example with a workspace switcher. */
  brand?: ReactNode;
  groups: ShellNavGroup[];
  /** Id of the open page. */
  active: string;
  onNavigate?: (id: string) => void;
  /** The router's link component, such as Next's Link. */
  linkAs?: ElementType;
  /** The three pages in the phone bar; the rest sit under "More". First three by default. */
  phoneIds?: string[];
  /** Left side of the top bar. TopSearch fits here. */
  search?: ReactNode;
  /** Right side of the top bar: ThemeToggle, bell, UserChip. */
  actions?: ReactNode;
  sidebarFooter?: ReactNode;
  /** Id of the page's heading. */
  labelledBy?: string;
  mainRef?: RefObject<HTMLElement | null>;
  className?: string;
  children: ReactNode;
}

function NavLink({ item, on, linkAs: Link = "a", onNavigate, ...rest }: { item: ShellNavItem; on: boolean; linkAs?: ElementType; onNavigate?: (id: string) => void } & Omit<ComponentProps<"a">, "onClick">) {
  const Comp: ElementType = item.href ? Link : "button";
  return <Comp {...(item.href ? { href: item.href } : { type: "button" })} aria-current={on ? "page" : undefined} onClick={() => onNavigate?.(item.id)} {...rest} />;
}

function Sidebar({ groups, active, onNavigate, linkAs, brand, footer }: Pick<DashboardShellProps, "groups" | "active" | "onNavigate" | "linkAs"> & { brand: ReactNode; footer?: ReactNode }) {
  const reduce = useReducedMotion();
  const [scope, run] = useAnimate<HTMLSpanElement>();
  const refs = useRef<Record<string, HTMLElement | null>>({});
  const lastY = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = refs.current[active];
    const rail = scope.current;
    if (!rail) return;
    if (!el) {
      run(rail, { opacity: 0 }, { duration: 0 });
      return;
    }
    el.scrollIntoView({ block: "nearest" });
    const y = el.offsetTop + (el.offsetHeight - 40) / 2;
    if (lastY.current === null || reduce) {
      run(rail, { y, opacity: 1 }, { duration: 0 });
      if (lastY.current === null && !reduce) run(rail, { scaleY: [0, 1] }, { duration: 0.6, delay: 0.45, ease: E_OUT });
    } else {
      run(rail, { y, opacity: 1 }, { duration: 0.5, ease: E_INOUT });
    }
    lastY.current = y;
  }, [active, reduce, run, scope]);

  return (
    <motion.aside
      aria-label="Primary"
      initial={{ opacity: 0, x: -24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.7, ease: E_OUT }}
      className="fy-scroll hidden h-full w-[224px] flex-none flex-col overflow-y-auto overscroll-contain rounded-[26px] bg-muted pb-[18px] pt-[22px] lg:flex xl:w-[252px]"
    >
      <div className="px-[26px]">{brand}</div>
      <div className="relative mt-8">
        <span ref={scope} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-[1] h-10 w-[5px] origin-center rounded-r-md bg-[var(--fy-700)] opacity-0" />
        {groups.map((g, gi) => (
          <nav key={g.id} aria-labelledby={`fy-nav-${g.id}`} className={gi ? "mt-5" : ""}>
            <p id={`fy-nav-${g.id}`} className="px-7 pb-3 text-xs font-medium uppercase tracking-[0.06em] text-[var(--fy-faint)]">
              {g.label}
            </p>
            <ul>
              {g.items.map((n) => {
                const on = n.id === active;
                const Icon = n.icon;
                return (
                  <li key={n.id}>
                    <NavLink
                      item={n}
                      on={on}
                      linkAs={linkAs}
                      onNavigate={onNavigate}
                      ref={(el: HTMLElement | null) => {
                        refs.current[n.id] = el;
                      }}
                      className={`fy-focus-in relative flex w-full items-center gap-3.5 px-7 py-2.5 text-left text-base transition-colors duration-200 ${on ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                    >
                      <Icon className={`h-[22px] w-[22px] flex-none transition-colors ${on ? "text-[var(--fy-mark)]" : ""}`} strokeWidth={1.7} />
                      {n.label}
                      {n.badge !== undefined ? (
                        <motion.span key={n.badge} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0, duration: 0.45 }} className="ml-auto rounded-md bg-[var(--fy-950)] px-[7px] py-0.5 text-[10.5px] font-semibold text-[#f0f7f2]">
                          {n.badge}
                        </motion.span>
                      ) : null}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </nav>
        ))}
      </div>
      {footer ? <div className="mt-auto px-[18px] pt-5">{footer}</div> : null}
    </motion.aside>
  );
}

function TabBar({ groups, active, onNavigate, linkAs, phoneIds }: Pick<DashboardShellProps, "groups" | "active" | "onNavigate" | "linkAs"> & { phoneIds: string[] }) {
  const all = groups.flatMap((g) => g.items);
  const main = all.filter((n) => phoneIds.includes(n.id));
  const more = groups.map((g) => ({ ...g, items: g.items.filter((n) => !phoneIds.includes(n.id)) })).filter((g) => g.items.length > 0);
  const [open, setOpen] = useState(false);
  const moreRef = useRef<HTMLButtonElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const sheetId = useId();
  const moreOn = !phoneIds.includes(active);
  const moreLabel = all.find((n) => n.id === active)?.label;

  useEffect(() => {
    if (!open) return;
    sheetRef.current?.querySelector<HTMLElement>("[data-sheet-item]")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        moreRef.current?.focus();
      }
      if (e.key === "Tab" && sheetRef.current) {
        const els = [...sheetRef.current.querySelectorAll<HTMLElement>("a,button")];
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    const mq = window.matchMedia("(min-width: 1024px)");
    const wide = () => {
      if (mq.matches) setOpen(false);
    };
    document.addEventListener("keydown", key);
    mq.addEventListener("change", wide);
    return () => {
      document.removeEventListener("keydown", key);
      mq.removeEventListener("change", wide);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    moreRef.current?.focus();
  };

  const cell = (on: boolean) =>
    `fy-focus-in relative flex h-14 w-full flex-col items-center justify-center gap-1 rounded-full text-[11.5px] font-semibold leading-none transition-colors sm:text-[12.5px] ${on ? "text-[#f2f8f4]" : "text-muted-foreground hover:text-foreground"}`;
  const pill = <motion.span layoutId="fy-tab-pill" className="fy-primary absolute inset-0 rounded-full" transition={{ type: "spring", bounce: 0, duration: 0.45 }} />;

  return (
    <div className="lg:hidden">
      <AnimatePresence>
        {open ? (
          <motion.button
            key="scrim"
            type="button"
            tabIndex={-1}
            aria-label="Close more pages"
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[39] cursor-default bg-[rgb(13_24_17/0.32)] backdrop-blur-[2px]"
          />
        ) : null}
      </AnimatePresence>
      <AnimatePresence>
        {open ? (
          <motion.div
            key="sheet"
            ref={sheetRef}
            id={sheetId}
            role="dialog"
            aria-modal="true"
            aria-label="More pages"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.16 } }}
            transition={{ type: "spring", bounce: 0, duration: 0.45 }}
            className="fy-scroll fixed inset-x-4 bottom-[calc(92px+env(safe-area-inset-bottom))] max-h-[calc(100dvh-112px)] overflow-y-auto overscroll-contain z-[41] mx-auto max-w-[360px] origin-bottom-right rounded-[22px] bg-card p-2.5 shadow-[var(--fy-pop)]"
          >
            <div className="flex items-center justify-between px-2.5 pb-1 pt-1">
              <p className="text-[15px] font-semibold">More</p>
              <button type="button" onClick={close} aria-label="Close" className="fy-focus grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>
            {more.map((g) => (
              <nav key={g.id} aria-labelledby={`fy-more-${g.id}`} className="mt-1">
                <p id={`fy-more-${g.id}`} className="px-3 pb-1.5 pt-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--fy-faint)]">
                  {g.label}
                </p>
                <ul className="grid gap-0.5">
                  {g.items.map((n) => {
                    const on = n.id === active;
                    const Icon = n.icon;
                    return (
                      <li key={n.id}>
                        <NavLink
                          item={n}
                          on={on}
                          linkAs={linkAs}
                          data-sheet-item
                          onNavigate={(id) => {
                            onNavigate?.(id);
                            close();
                          }}
                          className={`fy-focus-in flex h-12 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[15px] transition-colors ${on ? "bg-[var(--fy-soft)] font-semibold text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                        >
                          <Icon className={`h-5 w-5 flex-none ${on ? "text-[var(--fy-mark)]" : ""}`} strokeWidth={1.8} />
                          {n.label}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
      <nav aria-label="Primary" className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-4 pb-[env(safe-area-inset-bottom)]">
        <ul className="grid w-full max-w-[360px] grid-cols-4 gap-1 rounded-full bg-card p-1.5 shadow-[0_0_0_1px_var(--border),0_18px_40px_-14px_rgb(19_26_21/0.35)]">
          {main.map((n) => {
            const on = n.id === active;
            const Icon = n.icon;
            return (
              <li key={n.id}>
                <NavLink item={n} on={on} linkAs={linkAs} onNavigate={onNavigate} className={cell(on)}>
                  {on ? pill : null}
                  <span className="relative">
                    <Icon className="h-5 w-5" strokeWidth={1.8} />
                    {n.badge !== undefined ? (
                      <span className="absolute -right-3.5 -top-1.5 rounded-md bg-[var(--fy-950)] px-1 text-[9.5px] leading-[14px] text-[#f0f7f2] shadow-[0_0_0_2px_var(--card)]">{n.badge}</span>
                    ) : null}
                  </span>
                  <span className="relative">{n.label}</span>
                </NavLink>
              </li>
            );
          })}
          <li>
            <button
              ref={moreRef}
              type="button"
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls={open ? sheetId : undefined}
              onClick={() => setOpen((o) => !o)}
              className={cell(moreOn)}
            >
              {moreOn ? pill : null}
              <Ellipsis className="relative h-5 w-5" strokeWidth={1.8} />
              <span className="relative">More</span>
              {moreOn && moreLabel ? <span className="sr-only">, showing {moreLabel}</span> : null}
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

/** Sun and moon button. The new theme grows out of it in a circle, where the browser supports view transitions. */
export function ThemeToggle({ dark, onChange }: { dark: boolean; onChange: (dark: boolean) => void }) {
  const reduce = useReducedMotion();
  const flip = (btn: HTMLElement) => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (!doc.startViewTransition || reduce) {
      onChange(!dark);
      return;
    }
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    doc
      .startViewTransition(() => flushSync(() => onChange(!dark)))
      .ready.then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
          { duration: 620, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" },
        );
      })
      .catch(() => {
        /* the wipe is decoration */
      });
  };
  return (
    <motion.button
      type="button"
      whileHover={{ y: -2 }}
      onClick={(e) => flip(e.currentTarget)}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className="fy-focus relative grid h-11 w-11 place-items-center overflow-hidden rounded-full bg-card sm:h-12 sm:w-12"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={String(dark)} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.3, ease: E_OUT }}>
          {dark ? <Sun className="h-5 w-5" strokeWidth={1.8} /> : <Moon className="h-5 w-5" strokeWidth={1.8} />}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

/** Search box for the top bar. The "/" key jumps to it, Escape empties it. */
export function TopSearch({ value, onChange, placeholder = "Search", label = placeholder }: { value: string; onChange: (value: string) => void; placeholder?: string; label?: string }) {
  const id = useId();
  const searchRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <form role="search" className="relative w-full min-w-0 sm:max-w-[380px]" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-foreground" aria-hidden="true" />
      <input
        ref={searchRef}
        id={id}
        type="search"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onChange("");
        }}
        placeholder={placeholder}
        className="h-11 w-full rounded-full border-0 bg-card pl-11 pr-4 text-[15px] text-foreground outline-none placeholder:text-[var(--fy-faint)] focus-visible:shadow-[0_0_0_3px_var(--muted),0_0_0_5px_var(--fy-600)] sm:h-12 sm:pl-12 [&::-webkit-search-cancel-button]:hidden"
      />
    </form>
  );
}

/** The signed-in person: picture, name and one line under it. Also works as a menu trigger. */
export function UserChip({ name, detail, tint = "#f4c9b4", className = "", ...rest }: { name: string; detail?: string; tint?: string } & Omit<ComponentProps<"button">, "name">) {
  return (
    <button type="button" {...rest} className={`fy-focus items-center gap-3 rounded-full py-0.5 pl-0.5 pr-0.5 text-left xl:pr-1.5 ${className}`}>
      <Avatar name={name} tint={tint} size={44} />
      <span className="hidden xl:grid">
        <span className="max-w-[180px] truncate text-[15px] font-medium leading-tight">{name}</span>
        <span className="max-w-[180px] truncate text-[13px] text-muted-foreground">{detail}</span>
      </span>
    </button>
  );
}

export default function DashboardShell({ name, brand, groups, active, onNavigate, linkAs, phoneIds, search, actions, sidebarFooter, labelledBy, mainRef, className = "", children }: DashboardShellProps) {
  const ownRef = useRef<HTMLElement | null>(null);
  const ref = mainRef ?? ownRef;
  const phone = phoneIds ?? groups.flatMap((g) => g.items.map((n) => n.id)).slice(0, 3);

  // a new page starts at its top; on phones the window scrolls, on desktop this area does
  useEffect(() => {
    ref.current?.scrollTo({ top: 0 });
    if (window.matchMedia("(max-width: 1023px)").matches) window.scrollTo({ top: 0 });
  }, [active, ref]);

  return (
    <MotionConfig reducedMotion="user">
      <div className={`fy-root w-full ${className}`}>
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-[100rem] gap-[14px] p-2.5 sm:p-[14px] lg:h-[100dvh] lg:min-h-0 lg:overflow-hidden">
          <Sidebar
            groups={groups}
            active={active}
            onNavigate={onNavigate}
            linkAs={linkAs}
            footer={sidebarFooter}
            brand={
              brand ?? (
                <div className="flex items-center gap-3">
                  <Logo className="h-10 w-10 text-[var(--fy-mark)]" />
                  <span className="text-[20px] font-semibold leading-[1.1] tracking-[-0.03em]">{name}</span>
                </div>
              )
            }
          />

          <div className="flex min-w-0 flex-1 flex-col gap-2.5 sm:gap-[14px] lg:min-h-0">
            <motion.header
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: E_OUT, delay: 0.08 }}
              className="relative z-30 flex items-center gap-2 rounded-[22px] bg-muted p-2.5 sm:gap-3 sm:rounded-[26px] sm:px-4 sm:py-3"
            >
              {brand ? (
                <div className="min-w-0 flex-1 sm:flex-none lg:hidden">{brand}</div>
              ) : (
                <span className="grid h-11 w-11 flex-none place-items-center lg:hidden" title={name}>
                  <Logo className="h-9 w-9 text-[var(--fy-mark)]" />
                  <span className="sr-only">{name}</span>
                </span>
              )}
              {/* a custom brand needs the room on phones, so the search shrinks to its own size there */}
              <div className={brand ? "flex-none sm:min-w-0 sm:flex-1" : "min-w-0 flex-1"}>{search}</div>
              <div className="ml-auto flex items-center gap-1.5 sm:gap-3">{actions}</div>
            </motion.header>

            <motion.main
              ref={ref}
              layoutScroll
              tabIndex={-1}
              aria-labelledby={labelledBy}
              className="fy-scroll min-w-0 outline-none flex-1 rounded-[22px] bg-muted px-2.5 pb-28 pt-6 sm:rounded-[26px] sm:px-[22px] lg:min-h-0 lg:overflow-y-auto lg:pb-[22px]"
            >
              {children}
            </motion.main>
          </div>
        </div>

        <TabBar groups={groups} active={active} onNavigate={onNavigate} linkAs={linkAs} phoneIds={phone} />
        {/* above the phone tab bar */}
        <StackedPulseToasts className="bottom-[76px] z-[90] lg:bottom-0" />
      </div>
    </MotionConfig>
  );
}
