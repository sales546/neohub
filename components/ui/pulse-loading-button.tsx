"use client";

import { useRef, useState, type ComponentPropsWithRef, type MouseEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const pulseButtonVariants = cva(
  [
    "relative isolate inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden whitespace-nowrap font-medium select-none",
    "transition-[background-color,color,box-shadow,transform,opacity] duration-200 outline-none",
    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "active:scale-[0.97] motion-reduce:active:scale-100",
    "disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress",
    "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/75",
        outline: "border border-border bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground",
        ghost: "text-foreground hover:bg-accent hover:text-accent-foreground",
        destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        glow: [
          "bg-gradient-to-b from-indigo-500 to-violet-600 text-white",
          "shadow-[0_8px_24px_-8px_rgba(99,102,241,0.8),inset_0_1px_0_rgba(255,255,255,0.25)]",
          "hover:shadow-[0_12px_32px_-8px_rgba(99,102,241,0.95),inset_0_1px_0_rgba(255,255,255,0.3)]",
        ],
        link: "h-auto px-0 text-foreground underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-8 rounded-lg px-3 text-xs [&_svg]:size-3.5",
        default: "h-10 rounded-xl px-4 text-sm",
        lg: "h-12 rounded-xl px-6 text-base",
        icon: "size-10 rounded-xl",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface PulseLoadingButtonProps
  extends ComponentPropsWithRef<"button">,
    VariantProps<typeof pulseButtonVariants> {
  /** Shows a spinner, blocks clicks and sets aria-busy. Width stays the same. */
  loading?: boolean;
  /** Text read by screen readers and shown next to the spinner while loading. */
  loadingText?: string;
  /** Render the child element (e.g. a link) with button styles instead of a <button>. */
  asChild?: boolean;
  /** Turn off the pulse ripple that spreads from the click point. */
  disableRipple?: boolean;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

function Spinner() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className="animate-spin motion-reduce:animate-none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * A button with cva variants and sizes, a pulse ripple that spreads from the press point,
 * and a loading state that swaps the label for a spinner without changing width.
 * Passes every native button prop through and forwards its ref.
 */
export default function PulseLoadingButton({
  className,
  variant,
  size,
  loading = false,
  loadingText,
  asChild = false,
  disableRipple = false,
  disabled,
  type = "button",
  children = "Continue",
  onClick,
  ref,
  ...props
}: PulseLoadingButtonProps) {
  const reduce = useReducedMotion();
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const nextId = useRef(0);

  if (asChild) {
    return (
      <Slot className={cn(pulseButtonVariants({ variant, size }), className)} ref={ref} {...props}>
        {children}
      </Slot>
    );
  }

  function handleClick(e: MouseEvent<HTMLButtonElement>) {
    if (loading) {
      e.preventDefault();
      return;
    }
    if (!disableRipple && !reduce && variant !== "link") {
      const r = e.currentTarget.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 2.2;
      // keyboard clicks report 0,0: start those from the centre
      const fromKeyboard = e.clientX === 0 && e.clientY === 0;
      const x = fromKeyboard ? r.width / 2 : e.clientX - r.left;
      const y = fromKeyboard ? r.height / 2 : e.clientY - r.top;
      const id = nextId.current++;
      setRipples((list) => [...list, { id, x, y, size }]);
    }
    onClick?.(e);
  }

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      data-loading={loading || undefined}
      onClick={handleClick}
      className={cn(pulseButtonVariants({ variant, size }), className)}
      {...props}
    >
      <span
        className={cn(
          "inline-flex items-center gap-2 transition-[opacity,transform] duration-200",
          loading && !loadingText && "-translate-y-1 opacity-0",
          loading && loadingText && "hidden",
        )}
      >
        {children}
      </span>

      {loading && loadingText && (
        <span className="inline-flex items-center gap-2">
          <Spinner />
          <span>{loadingText}</span>
        </span>
      )}
      {loading && !loadingText && (
        <span className="absolute inset-0 grid place-items-center">
          <Spinner />
          <span className="sr-only">Loading</span>
        </span>
      )}

      <span aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <AnimatePresence>
          {ripples.map((r) => (
            <motion.span
              key={r.id}
              className="absolute rounded-full bg-current"
              style={{ left: r.x - r.size / 2, top: r.y - r.size / 2, width: r.size, height: r.size }}
              initial={{ scale: 0, opacity: 0.22 }}
              animate={{ scale: 1, opacity: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              onAnimationComplete={() => setRipples((list) => list.filter((x) => x.id !== r.id))}
            />
          ))}
        </AnimatePresence>
      </span>
    </button>
  );
}
