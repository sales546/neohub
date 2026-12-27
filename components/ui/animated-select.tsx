"use client";

/* eslint-disable react-hooks/refs -- MC2 UI component, kept close to the original */
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useAnchored } from "@/lib/use-anchored";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
}

export function AnimatedSelect({
  options,
  value,
  onChange,
  label,
  ariaLabel,
  id: buttonId,
  placeholder = "Select…",
  className,
}: {
  options: SelectOption[];
  value: string | null;
  onChange: (value: string) => void;
  label?: string;
  /** Names the field when no label is shown. */
  ariaLabel?: string;
  /** Id of the button, for a <label htmlFor>. */
  id?: string;
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pos = useAnchored(open, trigger, list, setOpen);
  const id = useId();
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [open]);

  function openList() {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  }

  function choose(i: number) {
    onChange(options[i].value);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open && ["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      openList();
      return;
    }
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(options.length - 1, a + 1));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(active);
    }
    // Escape closes this list only, not the form around it
    if (e.key === "Escape") e.stopPropagation();
    if (e.key === "Escape" || e.key === "Tab") setOpen(false);
  }

  return (
    <div ref={root} className={cn("relative w-full max-w-xs", className)}>
      {label && (
        <span id={`${id}-l`} className="mb-1.5 block text-sm font-medium">
          {label}
        </span>
      )}
      <button
        ref={trigger}
        id={buttonId}
        aria-label={ariaLabel}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={label ? `${id}-l` : undefined}
        aria-activedescendant={open ? `${id}-o${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className="flex h-11 w-full items-center gap-2 rounded-xl border bg-background px-3.5 text-left text-sm outline-none focus-visible:ring-4 focus-visible:ring-ring/15"
      >
        {selected?.icon}
        <span className={cn("flex-1 truncate", !selected && "text-muted-foreground")}>{selected?.label ?? placeholder}</span>
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />
      </button>
      <ul
        ref={list}
        id={`${id}-list`}
        role="listbox"
        style={{ ...pos, width: trigger.current?.offsetWidth }}
        className={cn(
          "fixed z-[45] max-h-72 origin-top overflow-y-auto rounded-xl border bg-popover p-1 text-foreground shadow-xl transition-[opacity,scale,visibility] duration-200 ease-[cubic-bezier(.3,.9,.3,1)]",
          open ? "visible scale-100 opacity-100" : "invisible scale-95 opacity-0",
        )}
      >
        {options.map((o, i) => (
          <li
            key={o.value}
            id={`${id}-o${i}`}
            role="option"
            aria-selected={o.value === value}
            onMouseMove={() => setActive(i)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(i)}
            className={cn("flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm", i === active && "bg-accent")}
          >
            {o.icon}
            <span className="flex-1">
              <span className="block">{o.label}</span>
              {o.description && <span className="block text-xs text-muted-foreground">{o.description}</span>}
            </span>
            {o.value === value && <Check className="size-4" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default AnimatedSelect;
