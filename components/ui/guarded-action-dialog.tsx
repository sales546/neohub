"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertTriangle, Info, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export interface GuardedActionDialogProps {
  /** Controlled open state. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Text or element for the button that opens the dialog. Pass null to hide it. */
  trigger?: ReactNode;
  title?: string;
  description?: ReactNode;
  /** Icon in the badge next to the title. */
  icon?: ReactNode;
  tone?: "default" | "destructive";
  size?: "sm" | "md" | "lg";
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Disable the confirm button, e.g. until a form is valid. */
  confirmDisabled?: boolean;
  /** Called on confirm. Return a promise to show a busy state; the dialog closes when it resolves. */
  onConfirm?: () => void | Promise<void>;
  /** When set, the user must type this exact phrase before confirm is enabled. */
  confirmPhrase?: string;
  /** Close when the backdrop is clicked. */
  dismissible?: boolean;
  className?: string;
}

const subscribe = () => () => {};
const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const SIZES = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-lg" } as const;

export default function GuardedActionDialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  trigger = "Open dialog",
  title = "Publish changes?",
  description = "Your edits will go live for everyone on the team. You can roll back from the history panel at any time.",
  icon,
  tone = "default",
  size = "md",
  children,
  confirmLabel = "Publish",
  cancelLabel = "Cancel",
  confirmDisabled = false,
  onConfirm,
  confirmPhrase,
  dismissible = true,
  className,
}: GuardedActionDialogProps) {
  const [inner, setInner] = useState(defaultOpen);
  const open = openProp ?? inner;
  const [busy, setBusy] = useState(false);
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const reduce = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descId = useId();
  const phraseId = useId();
  const [typed, setTyped] = useState("");
  const phraseOk = !confirmPhrase || typed.trim() === confirmPhrase;
  const blocked = confirmDisabled || !phraseOk;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!next) setTyped("");
      if (openProp === undefined) setInner(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  // Scroll lock, initial focus and focus restore.
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const { overflow, paddingRight } = document.body.style;
    const gap = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (gap > 0) document.body.style.paddingRight = `${gap}px`;
    const id = requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const auto = panel.querySelector<HTMLElement>("[data-autofocus]");
      const first = auto ?? panel.querySelector<HTMLElement>(FOCUSABLE);
      (first ?? panel).focus();
    });
    return () => {
      cancelAnimationFrame(id);
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      (previous ?? triggerRef.current)?.focus?.();
    };
  }, [open]);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      if (!busy) setOpen(false);
      return;
    }
    if (e.key !== "Tab" || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => el.offsetParent !== null,
    );
    if (!items.length) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  async function confirm() {
    if (busy || blocked) return;
    const result = onConfirm?.();
    if (result instanceof Promise) {
      setBusy(true);
      try {
        await result;
        setOpen(false);
      } catch {
        // keep the dialog open so the user can retry
      } finally {
        setBusy(false);
      }
    } else {
      setOpen(false);
    }
  }

  const destructive = tone === "destructive";
  const badge = icon ?? (destructive ? <AlertTriangle className="size-5" /> : <Info className="size-5" />);

  return (
    <>
      {trigger !== null && (
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className={cn(
            "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold shadow-sm transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98]",
            destructive
              ? "bg-destructive text-destructive-foreground hover:opacity-90"
              : "bg-primary text-primary-foreground hover:opacity-90",
          )}
        >
          {trigger}
        </button>
      )}

      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6">
                <motion.div
                  aria-hidden
                  className="absolute inset-0 bg-black/45 backdrop-blur-[3px]"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.2 }}
                  onClick={() => dismissible && !busy && setOpen(false)}
                />
                <motion.div
                  ref={panelRef}
                  role={destructive ? "alertdialog" : "dialog"}
                  aria-modal="true"
                  aria-labelledby={titleId}
                  aria-describedby={description ? descId : undefined}
                  tabIndex={-1}
                  onKeyDown={onKeyDown}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
                  transition={reduce ? { duration: 0.12 } : { type: "spring", stiffness: 420, damping: 32 }}
                  className={cn("relative w-full outline-none", SIZES[size], className)}
                >
                  {/* stacked layers behind the card */}
                  <div
                    aria-hidden
                    className="absolute inset-x-6 -bottom-2 h-full rounded-3xl border border-border bg-card/70 shadow-sm"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-x-3 -bottom-1 h-full rounded-3xl border border-border bg-card/85"
                  />
                  <div className="relative overflow-hidden rounded-3xl border border-border bg-popover text-popover-foreground shadow-[0_30px_80px_-30px_rgba(0,0,0,0.5)]">
                    <div
                      aria-hidden
                      className={cn(
                        "pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full blur-3xl",
                        destructive ? "bg-destructive/15" : "bg-foreground/[0.06]",
                      )}
                    />
                    <div className="relative flex items-start gap-4 p-5 pb-0 sm:p-6 sm:pb-0">
                      <span
                        aria-hidden
                        className={cn(
                          "flex size-11 shrink-0 items-center justify-center rounded-2xl border",
                          destructive
                            ? "border-destructive/25 bg-destructive/10 text-destructive"
                            : "border-border bg-muted text-foreground",
                        )}
                      >
                        {badge}
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <h2 id={titleId} className="text-base font-semibold tracking-tight sm:text-lg">
                          {title}
                        </h2>
                        {description && (
                          <div id={descId} className="mt-1.5 text-sm leading-relaxed text-pretty text-muted-foreground">
                            {description}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label="Close dialog"
                        onClick={() => !busy && setOpen(false)}
                        className="-mt-1 -mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <X className="size-4" aria-hidden />
                      </button>
                    </div>

                    {(children || confirmPhrase) && (
                      <div className="relative max-h-[50vh] space-y-4 overflow-y-auto px-5 pt-5 sm:px-6">
                        {children}
                        {confirmPhrase && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              confirm();
                            }}
                          >
                            <label htmlFor={phraseId} className="block text-sm text-muted-foreground">
                              Type <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold text-foreground">{confirmPhrase}</span> to confirm
                            </label>
                            <input
                              id={phraseId}
                              data-autofocus
                              value={typed}
                              onChange={(e) => setTyped(e.target.value)}
                              autoComplete="off"
                              spellCheck={false}
                              aria-invalid={typed.length > 0 && !phraseOk}
                              className={cn(
                                "mt-2 h-10 w-full rounded-xl border bg-background px-3 font-mono text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                typed.length > 0 && !phraseOk ? "border-destructive/60" : "border-input",
                                phraseOk && typed.length > 0 && "border-emerald-500/60",
                              )}
                            />
                          </form>
                        )}
                      </div>
                    )}

                    <div className="relative mt-6 flex flex-col-reverse gap-2 border-t border-border bg-muted/40 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                      <button
                        type="button"
                        onClick={() => setOpen(false)}
                        disabled={busy}
                        className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-background px-4 text-sm font-medium transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                      >
                        {cancelLabel}
                      </button>
                      <button
                        type="button"
                        onClick={confirm}
                        disabled={blocked || busy}
                        aria-busy={busy || undefined}
                        className={cn(
                          "inline-flex h-10 min-w-28 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold shadow-sm transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
                          destructive
                            ? "bg-destructive text-destructive-foreground hover:opacity-90"
                            : "bg-primary text-primary-foreground hover:opacity-90",
                        )}
                      >
                        {busy && (
                          <span
                            aria-hidden
                            className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
                          />
                        )}
                        {confirmLabel}
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
