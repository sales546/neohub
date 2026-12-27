import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { listStaff } from "@/lib/admin/staff";
import { LEAD_SOURCES, LEAD_STAGES, stageLabel } from "@/lib/admin/leads";
import { fmtDateTime, toISTInput } from "@/lib/admin/time";
import { addLeadNote, convertLead, updateLead } from "../actions";
import { Field, Notices, PickSelect, centreOptions } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/ui/form-fields";

export default async function LeadPage({ params, searchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, can } = await requirePermission("crm.lead.read");
  const { data: lead } = await supabase.from("leads").select("*").eq("id", id).maybeSingle();
  if (!lead) notFound();
  const [{ allCentres }, staff, { data: activity }, { data: company }, { data: quotes }] = await Promise.all([
    scopedCentres(supabase),
    listStaff(),
    supabase.from("lead_activities").select("*").eq("lead_id", id).order("created_at", { ascending: false }),
    supabase.from("companies").select("id, legal_name").eq("lead_id", id).maybeSingle(),
    supabase.from("quotes").select("id, status, created_at").eq("lead_id", id),
  ]);
  const email = Object.fromEntries(staff.map((s) => [s.user_id, s.email]));
  const edit = can("crm.lead.update");

  return (
    <>
      <PageHeader
        title={lead.name}
        description={[lead.company, lead.phone, lead.email].filter(Boolean).join(" · ")}
        actions={
          <>
            <StatusBadge status={lead.status}>{stageLabel(lead.status)}</StatusBadge>
            {can("crm.quote.manage") ? (
              <Button asChild variant="outline"><Link href={`/admin/quotes/new?lead=${lead.id}`}>Create quote</Link></Button>
            ) : null}
            {company ? (
              <Button asChild><Link href={`/admin/companies/${company.id}`}>Open client</Link></Button>
            ) : can("crm.company.manage") ? (
              <form action={convertLead}>
                <input type="hidden" name="id" value={lead.id} />
                <SubmitButton >Convert to client</SubmitButton>
              </form>
            ) : null}
          </>
        }
      />
      <Notices sp={sp} />

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Pipeline</CardTitle>
            <CardDescription>
              Came in {fmtDateTime(lead.created_at)} via {(lead.source || "website").replace("_", " ")}
              {lead.source_path ? ` (${lead.source_path})` : ""}. {lead.subject || lead.preferred_date || ""}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={updateLead} className="grid gap-4 md:grid-cols-2">
              <input type="hidden" name="id" value={lead.id} />
              <Field id="status" label="Stage"><PickSelect id="status" name="status" options={LEAD_STAGES} defaultValue={lead.status === "qualified" || lead.status === "closed" ? "contacted" : lead.status} /></Field>
              <Field id="source" label="Source"><PickSelect id="source" name="source" options={LEAD_SOURCES} defaultValue={lead.source || "website"} /></Field>
              <Field id="centre" label="Centre"><PickSelect id="centre" name="centre_id" options={centreOptions(allCentres)} blank="Not decided" defaultValue={lead.centre_id || undefined} /></Field>
              <Field id="assigned" label="Assigned to"><PickSelect id="assigned" name="assigned_to" options={staff.map((s) => [s.user_id, s.email])} blank="Unassigned" defaultValue={lead.assigned_to || undefined} /></Field>
              <Field id="tour" label="Tour (IST)"><Input id="tour" name="tour_at" type="datetime-local" defaultValue={toISTInput(lead.tour_at)} /></Field>
              <Field id="follow" label="Next follow-up (IST)"><Input id="follow" name="next_follow_up_at" type="datetime-local" defaultValue={toISTInput(lead.next_follow_up_at)} /></Field>
              <Field id="seats" label="Seats needed"><Input id="seats" name="seats_needed" type="number" min={1} defaultValue={lead.seats_needed ?? ""} /></Field>
              <Field id="lost" label="Lost reason (if lost)"><Input id="lost" name="lost_reason" defaultValue={lead.lost_reason ?? ""} placeholder="Price, location, chose competitor…" /></Field>
              <Field id="notes" label="Notes" className="md:col-span-2"><Textarea id="notes" name="notes" rows={3} defaultValue={lead.notes ?? ""} /></Field>
              {edit ? <SubmitButton className="justify-self-start">Save</SubmitButton> : null}
            </form>
          </CardContent>
        </Card>

        <div className="grid content-start gap-6">
          <Card>
            <CardHeader><CardTitle>Activity</CardTitle></CardHeader>
            <CardContent className="grid gap-4">
              {edit ? (
                <form action={addLeadNote} className="grid gap-2">
                  <input type="hidden" name="lead_id" value={lead.id} />
                  <PickSelect name="kind" options={[["note", "Note"], ["call", "Call"], ["follow_up", "Follow-up"]]} size="sm" label="Activity type" />
                  <Textarea name="body" rows={2} placeholder="Called, sent brochure…" aria-label="Activity" />
                  <SubmitButton size="sm" variant="outline" className="justify-self-start">Add</SubmitButton>
                </form>
              ) : null}
              <ol className="grid gap-3 text-sm">
                {(activity || []).map((a) => (
                  <li key={a.id} className="border-l-2 pl-3">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="outline" className="capitalize">{a.kind.replace("_", " ")}</Badge>
                      {fmtDateTime(a.created_at)} {email[a.created_by] ? `· ${email[a.created_by]}` : ""}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap">{a.body}</p>
                  </li>
                ))}
                {!activity?.length ? <li className="text-muted-foreground">No activity yet.</li> : null}
              </ol>
            </CardContent>
          </Card>
          {quotes?.length ? (
            <Card>
              <CardHeader><CardTitle>Quotes</CardTitle></CardHeader>
              <CardContent className="grid gap-2 text-sm">
                {quotes.map((q) => (
                  <Link key={q.id} href={`/admin/quotes/${q.id}`} className="flex justify-between hover:text-primary">
                    {fmtDateTime(q.created_at)} <StatusBadge status={q.status}>{q.status.replace("_", " ")}</StatusBadge>
                  </Link>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
