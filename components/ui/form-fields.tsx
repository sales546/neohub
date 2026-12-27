"use client";

/** The kit's select, date picker, checkbox and buttons for a plain <form action>: each sends its value under `name`. */
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import AnimatedSelect from "@/components/ui/animated-select";
import GuardedActionDialog from "@/components/ui/guarded-action-dialog";
import PresetDatePicker from "@/components/ui/preset-date-picker";
import PulseLoadingButton from "@/components/ui/pulse-loading-button";
import { iso, parseIso } from "@/lib/dates";

/** Puts a field back to its first value when its form is reset, which React does after a form action. */
function useReset(back: () => void) {
  const ref = useRef<HTMLInputElement>(null);
  const latest = useRef(back);
  useEffect(() => {
    latest.current = back;
  });
  useEffect(() => {
    const form = ref.current?.form;
    const run = () => latest.current();
    form?.addEventListener("reset", run);
    return () => form?.removeEventListener("reset", run);
  }, []);
  return ref;
}

/** The field's own value; starts over when the page hands it a new first value, such as another day. */
function useFieldValue(first: string) {
  const [state, setState] = useState({ first, value: first });
  if (state.first !== first) setState({ first, value: first });
  return [state.value, (value: string) => setState({ first, value })] as const;
}

export function SelectField({ name, options, defaultValue, label, id, className, onPick }: { name: string; options: { value: string; label: string }[]; defaultValue?: string; label?: string; id?: string; className?: string; onPick?: (value: string) => void }) {
  const first = defaultValue ?? options[0]?.value ?? "";
  const [value, setValue] = useFieldValue(first);
  const ref = useReset(() => setValue(first));
  return (
    <>
      <input ref={ref} type="hidden" name={name} value={value} />
      <AnimatedSelect
        id={id}
        ariaLabel={label}
        options={options}
        value={value}
        onChange={(v) => {
          setValue(v);
          onPick?.(v);
        }}
        className={className}
      />
    </>
  );
}

export function DateField({ name, defaultValue = "", label, id, required, className, locale = "en-GB" }: { name: string; /** As "2026-12-27". */ defaultValue?: string; label?: string; id?: string; required?: boolean; className?: string; locale?: string }) {
  const [value, setValue] = useFieldValue(defaultValue);
  const ref = useReset(() => setValue(defaultValue));
  return (
    <span className={`relative flex items-center ${className ?? ""}`}>
      {/* a text input behind the button, so the browser can still say "fill in this field" */}
      <input ref={ref} name={name} value={value} required={required} onChange={() => {}} tabIndex={-1} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1 opacity-0" />
      <PresetDatePicker id={id} locale={locale} label={label} value={value ? parseIso(value) : null} onChange={(d) => setValue(iso(d))} weekStart={1} className={`w-full [&>button]:w-full [&>button]:min-w-0 [&>button]:shadow-none ${value && !required ? "[&>button]:pr-14" : ""}`} />
      {value && !required ? (
        <button type="button" onClick={() => setValue("")} className="fy-focus absolute right-2 rounded-md px-1.5 py-1 text-xs text-muted-foreground hover:text-foreground">
          Clear
        </button>
      ) : null}
    </span>
  );
}

/** Submit button with a spinner while its form is being saved. */
export function SubmitButton({ children, ...props }: Omit<ComponentProps<typeof PulseLoadingButton>, "loading" | "type">) {
  const { pending } = useFormStatus();
  return (
    <PulseLoadingButton data-slot="button" data-variant={props.variant ?? "default"} {...props} type="submit" loading={pending}>
      {children}
    </PulseLoadingButton>
  );
}

/** Submit button for something that cannot be undone: asks first in a dialog, then sends its form. */
export function ConfirmSubmit({ children, title, description, confirmLabel, ...props }: { children: ReactNode; title: string; description?: string; confirmLabel: string } & Omit<ComponentProps<typeof PulseLoadingButton>, "loading" | "type" | "onClick" | "title">) {
  const { pending } = useFormStatus();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <>
      <PulseLoadingButton
        data-slot="button"
        data-variant={props.variant ?? "default"}
        {...props}
        ref={ref}
        loading={pending}
        onClick={() => {
          // let the browser point at an empty required field before asking
          if (ref.current?.form?.reportValidity() !== false) setOpen(true);
        }}
      >
        {children}
      </PulseLoadingButton>
      <GuardedActionDialog open={open} onOpenChange={setOpen} trigger={null} tone="destructive" title={title} description={description} confirmLabel={confirmLabel} onConfirm={() => ref.current?.form?.requestSubmit()} />
    </>
  );
}
