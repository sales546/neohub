import { requirePermission } from "@/lib/admin";
import { createManualInvoice } from "../actions";
import { Field, Notices, PickSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/form-fields";

export default async function NewInvoicePage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("billing.manage");
  const { data: companies } = await supabase.from("companies").select("id, legal_name").order("legal_name").limit(1000);
  return (
    <>
      <PageHeader title="New invoice" description="One-off charges, setup fees or a proforma. Add more lines on the next screen." />
      <Notices sp={sp} />
      <Card>
        <CardContent>
          <form action={createManualInvoice} className="grid gap-4 md:grid-cols-3">
            <Field id="c" label="Client"><PickSelect id="c" name="company_id" options={(companies || []).map((c) => [c.id, c.legal_name])} defaultValue={sp.company} /></Field>
            <Field id="k" label="Type"><PickSelect id="k" name="kind" options={[["tax", "Tax invoice"], ["proforma", "Proforma"]]} /></Field>
            <Field id="t" label="GST"><PickSelect id="t" name="taxable" options={[["on", "Taxable (GST added)"], ["off", "Not taxable (deposit)"]]} /></Field>
            <Field id="d" label="Description" className="md:col-span-2"><Input id="d" name="description" required /></Field>
            <Field id="a" label="Amount before GST (₹)"><Input id="a" name="amount" type="number" min={0} step="0.01" required /></Field>
            <SubmitButton className="justify-self-start">Create draft</SubmitButton>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
