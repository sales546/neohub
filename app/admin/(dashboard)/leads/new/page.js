import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { LEAD_SOURCES } from "@/lib/admin/leads";
import { createLead } from "../actions";
import { Field, Notices, PickSelect, centreOptions } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/ui/form-fields";

export default async function NewLeadPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("crm.lead.update");
  const { centres } = await scopedCentres(supabase);
  return (
    <>
      <PageHeader title="Add lead" description="Walk-ins, phone calls, WhatsApp chats and broker referrals." />
      <Notices sp={sp} />
      <Card>
        <CardContent>
          <form action={createLead} className="grid gap-4 md:grid-cols-2">
            <Field id="name" label="Name"><Input id="name" name="name" required /></Field>
            <Field id="phone" label="Phone"><Input id="phone" name="phone" type="tel" required /></Field>
            <Field id="email" label="Email"><Input id="email" name="email" type="email" /></Field>
            <Field id="company" label="Company"><Input id="company" name="company" /></Field>
            <Field id="source" label="Source"><PickSelect id="source" name="source" options={LEAD_SOURCES} defaultValue="walk_in" /></Field>
            <Field id="centre" label="Interested centre"><PickSelect id="centre" name="centre_id" options={centreOptions(centres)} blank="Not decided" /></Field>
            <Field id="seats" label="Seats needed"><Input id="seats" name="seats_needed" type="number" min={1} /></Field>
            <Field id="subject" label="Requirement" className="md:col-span-2"><Textarea id="subject" name="subject" rows={3} /></Field>
            <SubmitButton className="justify-self-start">Add lead</SubmitButton>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
