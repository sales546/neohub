import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { quoteTotals } from "@/lib/admin/quotes";
import { createContract } from "../actions";
import ContractFields from "../ContractFields";
import { Field, Notices, PickSelect, centreOptions } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/form-fields";

export default async function NewContractPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("contracts.manage");
  const { centres } = await scopedCentres(supabase);
  const isId = (v) => /^[0-9a-f-]{36}$/.test(v || "");
  const { data: quote } = isId(sp.quote) ? await supabase.from("quotes").select("*").eq("id", sp.quote).maybeSingle() : { data: null };
  const { data: companies } = await supabase.from("companies").select("id, legal_name, centre_id").neq("status", "exited").order("legal_name").limit(1000);
  const companyId = isId(sp.company) ? sp.company : quote?.company_id;
  const prefill = quote ? { monthly_rate: quoteTotals(quote.items, quote.discount_pct, 0).taxable, seats: quote.items.reduce((s, i) => s + Number(i.seats || 0), 0) || 1 } : {};
  return (
    <>
      <PageHeader title="New contract" description="Saved as a draft. Activate it once the agreement is signed." />
      <Notices sp={sp} />
      {quote && !quote.company_id ? <p className="text-sm text-muted-foreground">This quote isn’t linked to a client yet. Convert the lead to a client first, then pick it below.</p> : null}
      <Card>
        <CardContent>
          <form action={createContract} className="grid gap-4 md:grid-cols-3">
            {quote ? <input type="hidden" name="quote_id" value={quote.id} /> : null}
            <Field id="company" label="Client"><PickSelect id="company" name="company_id" options={(companies || []).map((c) => [c.id, c.legal_name])} defaultValue={companyId || companies?.[0]?.id} /></Field>
            <Field id="centre" label="Centre"><PickSelect id="centre" name="centre_id" options={centreOptions(centres)} defaultValue={quote?.centre_id || (companies || []).find((c) => c.id === companyId)?.centre_id || centres[0]?.id} /></Field>
            <div />
            <ContractFields k={prefill} />
            <SubmitButton className="justify-self-start">Save draft</SubmitButton>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
