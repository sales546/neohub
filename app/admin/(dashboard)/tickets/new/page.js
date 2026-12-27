import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { PRIORITIES } from "@/lib/helpdesk";
import { createStaffTicket } from "../actions";
import { centreOptions, Field, Notices, PickSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/ui/form-fields";

export default async function NewTicketPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("tickets.manage");
  const { centres } = await scopedCentres(supabase);
  const [{ data: companies }, { data: categories }] = await Promise.all([
    supabase.from("companies").select("id, legal_name").neq("status", "exited").order("legal_name"),
    supabase.from("ticket_categories").select("id, name").order("name"),
  ]);
  return (
    <>
      <PageHeader title="New ticket" description="Log a request that came in at the desk, by phone or on WhatsApp. SLA timers start now." />
      <Notices sp={sp} />
      <Card>
        <CardContent>
          <form action={createStaffTicket} className="grid gap-4 md:grid-cols-2">
            <Field id="centre_id" label="Centre"><PickSelect id="centre_id" name="centre_id" options={centreOptions(centres)} defaultValue={sp.centre} /></Field>
            <Field id="company_id" label="Client"><PickSelect id="company_id" name="company_id" options={(companies || []).map((c) => [c.id, c.legal_name])} blank="Walk-in / not a client" defaultValue={sp.company} /></Field>
            <Field id="category_id" label="Category"><PickSelect id="category_id" name="category_id" options={(categories || []).map((c) => [c.id, c.name])} blank="Uncategorised" /></Field>
            <Field id="priority" label="Priority"><PickSelect id="priority" name="priority" options={PRIORITIES} defaultValue="medium" /></Field>
            <Field id="source" label="Came in via"><PickSelect id="source" name="source" options={[["front_desk", "Front desk"], ["phone", "Phone"], ["whatsapp", "WhatsApp"], ["email", "Email"]]} /></Field>
            <Field id="requester_name" label="Requester name"><Input id="requester_name" name="requester_name" /></Field>
            <Field id="requester_email" label="Requester email" hint="Gets the acknowledgement and replies."><Input id="requester_email" name="requester_email" type="email" /></Field>
            <Field id="subject" label="Subject" className="md:col-span-2"><Input id="subject" name="subject" required maxLength={200} /></Field>
            <Field id="body" label="Details" className="md:col-span-2"><Textarea id="body" name="body" rows={5} /></Field>
            <SubmitButton className="md:col-span-2 md:justify-self-start">Create ticket</SubmitButton>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
