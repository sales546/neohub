"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type CheckedState = boolean | "indeterminate";

export interface InkStrokeCheckboxProps {
  /** Controlled state. Use "indeterminate" for a partly selected group. */
  checked?: CheckedState;
  defaultChecked?: CheckedState;
  onCheckedChange?: (checked: boolean) => void;
  label?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  required?: boolean;
  /** Adds a hidden native checkbox so the value is sent with a form. */
  name?: string;
  value?: string;
  id?: string;
  size?: "sm" | "md" | "lg";
  /** "card" wraps the box and label in a bordered, clickable tile. */
  variant?: "plain" | "card";
  className?: string;
}

const BOX = { sm: "size-4 rounded-[5px]", md: "size-5 rounded-md", lg: "size-6 rounded-[7px]" };
const TEXT = { sm: "text-[13px]", md: "text-sm", lg: "text-base" };

/**
 * A checkbox whose tick is drawn in with a quick pen stroke. Supports an indeterminate dash,
 * a label and hint wired to the control, a bordered card variant and form submission.
 */
export default function InkStrokeCheckbox({
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  label,
  description,
  disabled = false,
  required,
  name,
  value = "on",
  id,
  size = "md",
  variant = "plain",
  className,
}: InkStrokeCheckboxProps) {
  const [inner, setInner] = useState<CheckedState>(defaultChecked);
  const state = checkedProp ?? inner;
  const reduce = useReducedMotion();
  const autoId = useId();
  const boxId = id ?? `${autoId}-box`;
  const descId = `${autoId}-desc`;
  const on = state === true;
  const mixed = state === "indeterminate";
  const filled = on || mixed;

  function toggle() {
    if (disabled) return;
    const next = !on;
    if (checkedProp === undefined) setInner(next);
    onCheckedChange?.(next);
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    // Native checkboxes toggle on Space only.
    if (e.key === "Enter") e.preventDefault();
  }

  const draw = reduce ? { duration: 0 } : { duration: 0.32, ease: [0.65, 0, 0.35, 1] as const, delay: 0.05 };

  return (
    <div
      className={cn(
        "group/ink relative flex items-start gap-3",
        variant === "card" &&
          "rounded-2xl border border-border bg-card p-4 transition-colors has-[button:focus-visible]:ring-2 has-[button:focus-visible]:ring-ring",
        variant === "card" && filled && "border-foreground/60 bg-accent/60",
        variant === "card" && !disabled && "hover:border-foreground/30",
        disabled && "opacity-50",
        className,
      )}
    >
      <button
        id={boxId}
        type="button"
        role="checkbox"
        aria-checked={mixed ? "mixed" : on}
        aria-required={required || undefined}
        aria-describedby={description ? descId : undefined}
        disabled={disabled}
        onClick={toggle}
        onKeyDown={onKeyDown}
        className={cn(
          "relative mt-0.5 grid shrink-0 place-items-center border transition-[background-color,border-color,box-shadow,transform] duration-200 outline-none active:scale-90 disabled:cursor-not-allowed",
          BOX[size],
          variant === "plain" && "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          filled
            ? "border-primary bg-primary text-primary-foreground shadow-[0_2px_8px_-2px_rgba(0,0,0,0.35)]"
            : "border-input bg-background text-transparent shadow-xs hover:border-foreground/40",
        )}
      >
        <svg viewBox="0 0 24 24" fill="none" className="size-[78%]" aria-hidden>
          {mixed ? (
            <motion.path
              key="dash"
              d="M6 12h12"
              stroke="currentColor"
              strokeWidth={3.2}
              strokeLinecap="round"
              initial={{ pathLength: reduce ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={draw}
            />
          ) : (
            <motion.path
              key="tick"
              d="M5 12.5l4.6 4.5L19 7.5"
              stroke="currentColor"
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={false}
              animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
              transition={on ? draw : { duration: reduce ? 0 : 0.15 }}
            />
          )}
        </svg>
      </button>

      {(label || description) && (
        <div className={cn("min-w-0 leading-snug", TEXT[size])}>
          {label && (
            <label
              htmlFor={boxId}
              className={cn(
                "font-medium text-foreground select-none",
                disabled ? "cursor-not-allowed" : "cursor-pointer",
                variant === "card" && "after:absolute after:inset-0 after:rounded-2xl",
              )}
            >
              {label}
              {required && <span className="ml-0.5 text-destructive" aria-hidden>*</span>}
            </label>
          )}
          {description && (
            <p id={descId} className="mt-0.5 text-[0.9em] text-pretty text-muted-foreground">
              {description}
            </p>
          )}
        </div>
      )}

      {name && (
        <input
          type="checkbox"
          name={name}
          value={value}
          checked={on}
          required={required}
          disabled={disabled}
          readOnly
          tabIndex={-1}
          aria-hidden
          className="pointer-events-none absolute size-px opacity-0"
        />
      )}
    </div>
  );
}
