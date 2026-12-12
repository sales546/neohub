import { PRIORITIES } from "@/lib/helpdesk";
import { requirePortal } from "@/lib/portal";
import { newTicket } from "../../actions";
import { Field, Notices, PickSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default async function NewPortalTicket({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePortal();
  const { data: categories } = await supabase.from("ticket_categories").select("id, name").order("name");
  return (
    <>
      <PageHeader title="New request" description="Tell us what you need. You'll get an email with the ticket number and expected response time." />
      <Notices sp={sp} />
      <Card>
        <CardContent className="pt-6">
          <form action={newTicket} className="grid gap-4 md:grid-cols-2">
            <Field id="category_id" label="About"><PickSelect id="category_id" name="category_id" options={(categories || []).map((c) => [c.id, c.name])} blank="Something else" /></Field>
            <Field id="priority" label="How urgent?"><PickSelect id="priority" name="priority" options={PRIORITIES} defaultValue="medium" /></Field>
            <Field id="subject" label="Subject" className="md:col-span-2"><Input id="subject" name="subject" required maxLength={200} /></Field>
            <Field id="body" label="Details" className="md:col-span-2"><Textarea id="body" name="body" rows={6} /></Field>
            <Button type="submit" className="md:justify-self-start">Send</Button>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
