"use client";

/** A form in a modal, made from a list of fields: text, date, select, percent or people. */
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import AnimatedSelect from "@/components/ui/animated-select";
import { FIELD_CLS, asOptions, type Person } from "@/components/ui/dashboard-blocks";
import InkStrokeCheckbox from "@/components/ui/ink-stroke-checkbox";
import PresetDatePicker from "@/components/ui/preset-date-picker";
import ValueBubbleSlider from "@/components/ui/value-bubble-slider";
import { E_OUT } from "@/lib/dashboard-motion";
import { iso, parseIso } from "@/lib/dates";

export interface Field {
  name: string;
  label: string;
  type: "text" | "percent" | "date" | "select" | "people";
  /** For "people": the chosen ids, comma separated. */
  value: string;
  people?: Person[];
  options?: string[];
  min?: string;
}

export default function FormDialog({ title, fields, submit, weekStart = 1, onClose, onSubmit }: { title: string; fields: Field[]; submit: string; weekStart?: 0 | 1; onClose: () => void; onSubmit: (v: Record<string, string>) => void }) {
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.name, f.value])));
  const put = (name: string, v: string) => setVals((all) => ({ ...all, [name]: v }));
  const boxRef = useRef<HTMLFormElement | null>(null);
  const id = useId();
  // a ref, so parent re-renders (the running timer) do not re-run the effect and steal focus
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    boxRef.current?.querySelector<HTMLElement>("input")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab" && boxRef.current) {
        const els = [...boxRef.current.querySelectorAll<HTMLElement>("input,button")];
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
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      prev?.focus?.();
    };
  }, []);
  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!vals[fields[0].name]?.trim()) return;
    onSubmit(vals);
  };
  const inputCls =
    "h-12 w-full rounded-xl border-[1.5px] border-border bg-muted px-3.5 text-[15px] text-foreground outline-none transition-[border-color,box-shadow] focus-visible:border-[var(--fy-600)] focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--fy-600)_20%,transparent)]";
  return (
    <motion.div className="fixed inset-0 z-[60] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button type="button" tabIndex={-1} aria-label="Close dialog" className="absolute inset-0 cursor-default bg-[rgb(13_24_17/0.4)] backdrop-blur-[3px]" onClick={onClose} />
      <motion.form
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        onSubmit={send}
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.16 } }}
        transition={{ duration: 0.35, ease: E_OUT }}
        className="fy-scroll relative grid max-h-[calc(100dvh-2rem)] w-full max-w-[420px] gap-4 overflow-y-auto rounded-[22px] bg-card p-6 text-foreground shadow-[0_30px_80px_-20px_rgb(19_26_21/0.45)]"
      >
        <div className="flex items-center justify-between">
          <h2 id={`${id}-t`} className="text-[22px] font-semibold tracking-[-0.03em]">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="fy-focus grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>
        {fields.map((f) =>
          f.type === "people" ? (
            <fieldset key={f.name}>
              <legend className="mb-1.5 text-[13.5px] font-medium text-muted-foreground">{f.label}</legend>
              <div className="grid grid-cols-2 gap-1.5">
                {f.people?.map((p) => {
                  const ids = vals[f.name].split(",").filter(Boolean);
                  const on = ids.includes(p.id);
                  return (
                    <InkStrokeCheckbox
                      key={p.id}
                      variant="card"
                      size="sm"
                      className="gap-2 rounded-xl p-2.5"
                      label={p.name}
                      checked={on}
                      onCheckedChange={() => put(f.name, (on ? ids.filter((x) => x !== p.id) : [...ids, p.id]).join(","))}
                    />
                  );
                })}
              </div>
            </fieldset>
          ) : f.type === "select" ? (
            <AnimatedSelect key={f.name} label={f.label} options={asOptions(f.options ?? [])} value={vals[f.name]} onChange={(x) => put(f.name, x)} className={FIELD_CLS} />
          ) : f.type === "percent" ? (
            <ValueBubbleSlider key={f.name} label={f.label} value={[Number(vals[f.name])]} onValueChange={([x]) => put(f.name, String(x))} formatValue={(x) => `${x}%`} />
          ) : f.type === "date" ? (
            <div key={f.name} className="grid gap-1.5">
              <span className="text-[13.5px] font-medium text-muted-foreground">{f.label}</span>
              <PresetDatePicker label={f.label} value={parseIso(vals[f.name])} minDate={f.min ? parseIso(f.min) : undefined} weekStart={weekStart} onChange={(d) => put(f.name, iso(d))} className={FIELD_CLS} />
            </div>
          ) : (
            <label key={f.name} className="grid gap-1.5 text-[13.5px] font-medium text-muted-foreground">
              {f.label}
              <input required={f === fields[0]} maxLength={60} value={vals[f.name]} onChange={(e) => put(f.name, e.target.value)} className={inputCls} />
            </label>
          ),
        )}
        <div className="mt-1.5 flex justify-end gap-2.5">
          <button type="button" onClick={onClose} className="fy-ghost fy-focus h-11 rounded-full px-5 text-[15px] font-medium">
            Cancel
          </button>
          <button type="submit" className="fy-primary fy-focus h-11 rounded-full px-5 text-[15px] font-medium">
            {submit}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}
