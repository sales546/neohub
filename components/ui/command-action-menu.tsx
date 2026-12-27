"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useAnchored } from "@/lib/use-anchored";
import { cn } from "@/lib/utils";

export type MenuEntry =
  | { type: "item"; id: string; label: string; icon?: LucideIcon; shortcut?: string; destructive?: boolean; disabled?: boolean }
  | { type: "checkbox"; id: string; label: string; checked: boolean; shortcut?: string }
  | { type: "radio"; id: string; label: string; group: string; checked: boolean; shortcut?: string }
  | { type: "label"; label: string }
  | { type: "separator" };

export interface CommandActionMenuProps {
  /** Text or node shown in the trigger button. */
  trigger?: ReactNode;
  entries?: MenuEntry[];
  /** Fired when an action item is chosen. */
  onAction?: (id: string) => void;
  /** Fired when a checkbox or radio item changes. */
  onEntriesChange?: (entries: MenuEntry[]) => void;
  /** Start with the menu open (without moving focus), e.g. for previews. */
  defaultOpen?: boolean;
  className?: string;
}

const DEFAULT_ENTRIES: MenuEntry[] = [
  { type: "label", label: "My account" },
  { type: "item", id: "profile", label: "Profile", shortcut: "⇧⌘P" },
  { type: "item", id: "billing", label: "Billing", shortcut: "⌘B" },
  { type: "item", id: "settings", label: "Settings", shortcut: "⌘," },
  { type: "separator" },
  { type: "checkbox", id: "status-bar", label: "Show status bar", checked: true },
  { type: "checkbox", id: "activity", label: "Show activity", checked: false },
  { type: "separator" },
  { type: "item", id: "logout", label: "Log out", shortcut: "⇧⌘Q", destructive: true },
];

type Focusable = Exclude<MenuEntry, { type: "label" } | { type: "separator" }>;
const isFocusable = (e: MenuEntry): e is Focusable => (e.type === "item" ? !e.disabled : e.type === "checkbox" || e.type === "radio");

/**
 * A dropdown menu opened from a button, with labels, separators, shortcuts, checkbox and
 * radio items. Full keyboard support: arrows, Home/End, type-ahead, Enter/Space and Escape.
 */
export default function CommandActionMenu({
  trigger = "Options",
  entries = DEFAULT_ENTRIES,
  onAction,
  onEntriesChange,
  defaultOpen = false,
  className,
}: CommandActionMenuProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [grabFocus, setGrabFocus] = useState(false);
  const [active, setActive] = useState(-1);
  const [last, setLast] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const typed = useRef({ text: "", at: 0 });
  const reduce = useReducedMotion();
  const menuId = useId();
  const pos = useAnchored(open, triggerRef, menuRef, setOpen);
  const triggerId = useId();

  const focusables = entries.map((e, i) => (isFocusable(e) ? i : -1)).filter((i) => i >= 0);

  const close = useCallback((refocus = true) => {
    setOpen(false);
    setActive(-1);
    if (refocus) triggerRef.current?.focus();
  }, []);

  const openAt = (where: "first" | "last") => {
    setOpen(true);
    setGrabFocus(true);
    setActive(where === "first" ? focusables[0] : focusables[focusables.length - 1]);
  };

  useEffect(() => {
    if (!open || !grabFocus) return;
    if (active >= 0) itemRefs.current[active]?.focus();
    else menuRef.current?.focus();
  }, [open, active, grabFocus]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !triggerRef.current?.contains(t)) close(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, close]);

  const choose = (index: number) => {
    const e = entries[index];
    if (!e || !isFocusable(e)) return;
    if (e.type === "item") {
      setLast(e.label);
      onAction?.(e.id);
      close();
      return;
    }
    const next = entries.map((x) => {
      if (e.type === "checkbox" && x.type === "checkbox" && x.id === e.id) return { ...x, checked: !x.checked };
      if (e.type === "radio" && x.type === "radio" && x.group === e.group) return { ...x, checked: x.id === e.id };
      return x;
    });
    onEntriesChange?.(next);
  };

  const move = (dir: 1 | -1) => {
    const pos = focusables.indexOf(active);
    const next = pos < 0 ? (dir === 1 ? 0 : focusables.length - 1) : (pos + dir + focusables.length) % focusables.length;
    setActive(focusables[next]);
  };

  const onMenuKey = (e: KeyboardEvent) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        move(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        move(-1);
        break;
      case "Home":
        e.preventDefault();
        setActive(focusables[0]);
        break;
      case "End":
        e.preventDefault();
        setActive(focusables[focusables.length - 1]);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (active >= 0) choose(active);
        break;
      case "Escape":
        e.preventDefault();
        close();
        break;
      case "Tab":
        close(false);
        break;
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const now = e.timeStamp;
          const t = typed.current;
          t.text = now - t.at > 600 ? e.key.toLowerCase() : t.text + e.key.toLowerCase();
          t.at = now;
          const hit = focusables.find((i) => (entries[i] as Focusable).label.toLowerCase().startsWith(t.text));
          if (hit !== undefined) setActive(hit);
        }
    }
  };

  const onTriggerKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openAt("first");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      openAt("last");
    }
  };

  return (
    <div className={cn("relative inline-block text-left", className)}>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? close() : openAt("first"))}
        onKeyDown={onTriggerKey}
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground shadow-sm transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {trigger}
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-labelledby={triggerId}
            tabIndex={-1}
            onKeyDown={onMenuKey}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            style={pos}
            className="fixed z-50 max-h-[min(30rem,calc(100dvh-1rem))] w-60 max-w-[calc(100vw-2rem)] origin-top-left overflow-y-auto rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg outline-none"
          >
            {entries.map((e, i) => {
              if (e.type === "separator") return <div key={`sep-${i}`} role="separator" className="-mx-1 my-1 h-px bg-border" />;
              if (e.type === "label")
                return (
                  <div key={`label-${i}`} className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                    {e.label}
                  </div>
                );
              const disabled = e.type === "item" && e.disabled;
              const Icon = e.type === "item" ? e.icon : undefined;
              const role = e.type === "item" ? "menuitem" : e.type === "checkbox" ? "menuitemcheckbox" : "menuitemradio";
              return (
                <div
                  key={e.id}
                  ref={(el) => {
                    itemRefs.current[i] = el;
                  }}
                  role={role}
                  tabIndex={active === i ? 0 : -1}
                  aria-disabled={disabled || undefined}
                  aria-checked={e.type === "item" ? undefined : e.checked}
                  onClick={() => !disabled && choose(i)}
                  onPointerMove={() => {
                    if (disabled || active === i) return;
                    setGrabFocus(true);
                    setActive(i);
                  }}
                  className={cn(
                    "relative flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none select-none",
                    e.type !== "item" && "pl-8",
                    active === i && "bg-accent text-accent-foreground",
                    e.type === "item" && e.destructive && "text-destructive",
                    e.type === "item" && e.destructive && active === i && "bg-destructive/10 text-destructive",
                    disabled && "pointer-events-none opacity-50",
                  )}
                >
                  {e.type !== "item" && (
                    <span className="absolute left-2 flex size-4 items-center justify-center" aria-hidden>
                      {e.checked &&
                        (e.type === "checkbox" ? <Check className="size-4" /> : <span className="size-2 rounded-full bg-current" />)}
                    </span>
                  )}
                  {Icon && <Icon className="size-4 shrink-0 opacity-70" aria-hidden />}
                  <span className="flex-1 truncate">{e.label}</span>
                  {e.shortcut && (
                    <kbd className="ml-auto font-sans text-xs tracking-widest text-muted-foreground">{e.shortcut}</kbd>
                  )}
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <p className="sr-only" aria-live="polite">
        {last ? `${last} selected` : ""}
      </p>
    </div>
  );
}
