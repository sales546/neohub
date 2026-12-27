import { Field, PickSelect } from "@/components/admin/FormBits";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PLANS } from "@/lib/admin/contracts";
import { DateField } from "@/components/ui/form-fields";

export default function ContractFields({ k = {} }) {
  const n = (name, label, props = {}) => (
    <Field id={name} label={label}><Input id={name} name={name} type="number" min={0} step="any" defaultValue={k[name] ?? props.default ?? ""} required={props.required} /></Field>
  );
  return (
    <>
      <Field id="plan" label="Plan"><PickSelect id="plan" name="plan" options={PLANS} defaultValue={k.plan || "desk"} /></Field>
      {n("seats", "Seats", { default: 1 })}
      {n("monthly_rate", "Monthly rate before GST (₹)", { required: true })}
      <Field id="starts_on" label="Starts on"><DateField id="starts_on" name="starts_on" required defaultValue={k.starts_on ?? ""} /></Field>
      <Field id="ends_on" label="Ends on (optional)"><DateField id="ends_on" name="ends_on" defaultValue={k.ends_on ?? ""} /></Field>
      {n("lock_in_months", "Lock-in (months)", { default: 0 })}
      {n("notice_days", "Notice period (days)", { default: 30 })}
      {n("escalation_pct", "Yearly escalation %", { default: 0 })}
      {n("deposit_amount", "Security deposit (₹)", { default: 0 })}
      {n("monthly_credits_hours", "Meeting-room credits (hours / month)", { default: 0 })}
      <Field id="notes" label="Notes" className="md:col-span-3"><Textarea id="notes" name="notes" rows={2} defaultValue={k.notes ?? ""} /></Field>
    </>
  );
}
