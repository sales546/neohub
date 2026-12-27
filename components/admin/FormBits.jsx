import { Children, cloneElement } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { StatCard, View } from "@/components/ui/dashboard-blocks";
import { SelectField } from "@/components/ui/form-fields";
import { Label } from "@/components/ui/label";
import { thisMonthIST } from "@/lib/admin/time";
import { cn } from "@/lib/utils";

export function Field({ id, label, hint, className, children }) {
  return (
    <div className={cn("grid gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

/** ?error= from server-action redirects. It stays on the page; ?notice= is shown as a toast by AdminShell. */
export function Notices({ sp }) {
  const error = typeof sp?.error === "string" ? sp.error.slice(0, 300) : null;
  return error ? (
    <Alert variant="destructive">
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  ) : null;
}

export const RUPEES = { style: "currency", currency: "INR", maximumFractionDigits: 2, trailingZeroDisplay: "stripIfInteger" };

/** One number that counts up. Pass `money` for rupees, `value` for anything else. */
export function Stat({ label, value, money, hint, ...card }) {
  return money === undefined ? (
    <StatCard title={label} value={value} note={hint || undefined} {...card} />
  ) : (
    <StatCard title={label} value={Number(money) || 0} format={RUPEES} locale="en-IN" note={hint || undefined} {...card} />
  );
}

/** Number cards in a row; the first one is the coloured one. */
export function StatGrid({ children }) {
  return <View className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">{Children.toArray(children).map((stat, i) => cloneElement(stat, { hero: i === 0 }))}</View>;
}

/** Form select. `blank` adds a "none" choice that server actions read as null. */
export function PickSelect({ id, name, options, defaultValue, blank, className, size, label }) {
  const all = blank ? [["none", blank], ...options] : options;
  return (
    <SelectField
      id={id}
      name={name}
      label={label}
      defaultValue={defaultValue == null ? undefined : String(defaultValue)}
      options={all.map(([value, text]) => ({ value: String(value), label: text }))}
      className={cn("max-w-none [&>button]:shadow-none", size === "sm" ? "min-w-40 [&>button]:h-8 [&>button]:px-3" : "[&>button]:h-10", className)}
    />
  );
}

/** Picks one of the last 24 months; `value` is "2026-12" and stays in the list however old it is. */
export function MonthSelect({ value, id }) {
  const [y, m] = thisMonthIST().split("-").map(Number);
  const months = Array.from({ length: 25 }, (_, i) => new Date(Date.UTC(y, m - i, 1)).toISOString().slice(0, 7));
  if (!months.includes(value)) months.push(value);
  const name = (month) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", month: "long", year: "numeric" });
  return <PickSelect id={id} name="month" label="Month" options={months.map((month) => [month, name(month)])} defaultValue={value} className="w-52" />;
}

export const centreOptions = (centres) => centres.map((c) => [c.id, c.name]);
