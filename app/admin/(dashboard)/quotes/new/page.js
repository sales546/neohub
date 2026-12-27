import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { createQuote } from "../actions";
import { Field, Notices, PickSelect, centreOptions } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/form-fields";

export default async function NewQuotePage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("crm.quote.manage");
  const { centres } = await scopedCentres(supabase);
  const leadId = /^[0-9a-f-]{36}$/.test(sp.lead || "") ? sp.lead : null;
  const companyId = /^[0-9a-f-]{36}$/.test(sp.company || "") ? sp.company : null;
  const { data: lead } = leadId ? await supabase.from("leads").select("name, company, centre_id").eq("id", leadId).maybeSingle() : { data: null };
  const { data: company } = companyId ? await supabase.from("companies").select("legal_name, centre_id").eq("id", companyId).maybeSingle() : { data: null };
  return (
    <>
      <PageHeader title="New quote" description="Pick the centre first; items come from its inventory." />
      <Notices sp={sp} />
      <Card>
        <CardContent>
          <form action={createQuote} className="grid gap-4 md:grid-cols-3">
            {leadId ? <input type="hidden" name="lead_id" value={leadId} /> : null}
            {companyId ? <input type="hidden" name="company_id" value={companyId} /> : null}
            <Field id="client" label="Client name"><Input id="client" name="client_name" required defaultValue={company?.legal_name || lead?.company || lead?.name || ""} /></Field>
            <Field id="centre" label="Centre"><PickSelect id="centre" name="centre_id" options={centreOptions(centres)} defaultValue={company?.centre_id || lead?.centre_id || centres[0]?.id} /></Field>
            <SubmitButton className="self-end justify-self-start">Start quote</SubmitButton>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
