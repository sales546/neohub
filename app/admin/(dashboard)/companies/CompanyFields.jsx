import { Field, PickSelect, centreOptions } from "@/components/admin/FormBits";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GST_STATES } from "@/lib/billing";

const STATE_OPTIONS = Object.entries(GST_STATES).map(([code, name]) => [code, `${code} · ${name}`]);

export default function CompanyFields({ company = {}, centres }) {
  return (
    <>
      <Field id="legal" label="Legal name"><Input id="legal" name="legal_name" required defaultValue={company.legal_name ?? ""} /></Field>
      <Field id="brand" label="Brand name"><Input id="brand" name="brand_name" defaultValue={company.brand_name ?? ""} /></Field>
      <Field id="gstin" label="GSTIN" hint="Sets the place of supply automatically."><Input id="gstin" name="gstin" maxLength={15} className="uppercase" defaultValue={company.gstin ?? ""} /></Field>
      <Field id="pan" label="PAN"><Input id="pan" name="pan" maxLength={10} className="uppercase" defaultValue={company.pan ?? ""} /></Field>
      <Field id="state" label="State (place of supply)"><PickSelect id="state" name="state_code" options={STATE_OPTIONS} defaultValue={company.state_code || "09"} /></Field>
      <Field id="centre" label="Home centre"><PickSelect id="centre" name="centre_id" options={centreOptions(centres)} blank="Not decided" defaultValue={company.centre_id || undefined} /></Field>
      <Field id="email" label="Billing email"><Input id="email" name="billing_email" type="email" defaultValue={company.billing_email ?? ""} /></Field>
      <Field id="phone" label="Phone"><Input id="phone" name="phone" defaultValue={company.phone ?? ""} /></Field>
      <Field id="address" label="Billing address" className="md:col-span-2"><Textarea id="address" name="billing_address" rows={2} defaultValue={company.billing_address ?? ""} /></Field>
      <Field id="notes" label="Notes" className="md:col-span-2"><Textarea id="notes" name="notes" rows={2} defaultValue={company.notes ?? ""} /></Field>
    </>
  );
}
