import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { listStaff } from "@/lib/admin/staff";
import { fmtDateTime } from "@/lib/admin/time";
import { PRIORITIES, TICKET_STATUSES } from "@/lib/helpdesk";
import { slaState } from "@/lib/sla";
import { draftReply, escalateTicket, replyTicket, updateTicket } from "../actions";
import { Field, Notices, PickSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/ui/form-fields";
import InkStrokeCheckbox from "@/components/ui/ink-stroke-checkbox";

export default async function TicketPage({ params, searchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, can } = await requirePermission("tickets.read");
  const { data: t } = await supabase.from("tickets").select("*, companies(id, legal_name), centres(name), ticket_categories(name)").eq("id", id).maybeSingle();
  if (!t) notFound();
  const [{ data: events }, { data: categories }, { data: canned }, staff] = await Promise.all([
    supabase.from("ticket_events").select("*").eq("ticket_id", id).order("created_at"),
    supabase.from("ticket_categories").select("id, name").order("name"),
    supabase.from("canned_replies").select("id, title").order("title"),
    listStaff(),
  ]);
  const manage = can("tickets.manage");
  const who = Object.fromEntries(staff.map((s) => [s.user_id, s.email]));
  const sla = (due, done) => slaState(due, done, t.created_at);

  return (
    <>
      <PageHeader title={`#${t.number} · ${t.subject}`}
        description={`${t.companies?.legal_name || t.requester_name || "Walk-in"} · ${t.centres?.name} · via ${t.source.replace("_", " ")}`}
        actions={<>
          <StatusBadge status={t.status}>{t.status.replace(/_/g, " ")}</StatusBadge>
          {t.companies ? <Button asChild variant="outline"><Link href={`/admin/companies/${t.companies.id}?tab=tickets`}>Client</Link></Button> : null}
          {manage && t.escalation_level < 4 && !["resolved", "closed"].includes(t.status) ? <form action={escalateTicket}><input type="hidden" name="id" value={id} /><SubmitButton variant="outline">Escalate (L{t.escalation_level} → L{t.escalation_level + 1})</SubmitButton></form> : null}
        </>} />
      <Notices sp={sp} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="grid content-start gap-4">
          {(events || []).map((e) => (
            <div key={e.id} className={`rounded-lg border p-3 text-sm ${e.internal ? "border-dashed bg-muted/50" : e.author_kind === "client" ? "bg-card" : "bg-primary/5"} ${e.kind !== "comment" ? "py-2 text-xs text-muted-foreground" : ""}`}>
              <div className="mb-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                <span className="font-medium capitalize text-foreground">{e.author_kind === "staff" ? who[e.author_id] || "Staff" : e.author_kind}</span>
                <span>{fmtDateTime(e.created_at)}</span>
                {e.internal ? <Badge variant="outline">internal</Badge> : null}
              </div>
              <p className="whitespace-pre-wrap">{e.body}</p>
            </div>
          ))}
          {manage && t.status !== "closed" ? (
            <Card>
              <CardContent className="grid gap-3 pt-6">
                <form action={replyTicket} className="grid gap-3">
                  <input type="hidden" name="id" value={id} />
                  <Textarea name="body" rows={5} placeholder="Reply to the client, or tick 'internal' for a staff-only note." />
                  <div className="flex flex-wrap items-end gap-3">
                    {(canned || []).length ? <Field id="canned_id" label="Or a canned reply"><PickSelect id="canned_id" name="canned_id" options={canned.map((c) => [c.id, c.title])} blank="—" /></Field> : null}
                    <InkStrokeCheckbox name="internal" label="Internal note" />
                    <SubmitButton >Send</SubmitButton>
                  </div>
                </form>
                <form action={draftReply}><input type="hidden" name="id" value={id} /><SubmitButton variant="ghost" size="sm">Draft a reply with AI</SubmitButton></form>
              </CardContent>
            </Card>
          ) : null}
        </div>
        <div className="grid content-start gap-4">
          <Card>
            <CardHeader><CardTitle>SLA</CardTitle></CardHeader>
            <CardContent className="grid gap-2 text-sm">
              <p>First response: {t.first_response_due ? fmtDateTime(t.first_response_due) : "—"} <Badge variant="outline">{sla(t.first_response_due, t.first_responded_at)}</Badge></p>
              <p>Resolution: {t.resolution_due ? fmtDateTime(t.resolution_due) : "—"} <Badge variant="outline">{sla(t.resolution_due, t.resolved_at)}</Badge></p>
              {t.paused_at ? <p className="text-muted-foreground">Clock paused since {fmtDateTime(t.paused_at)}</p> : null}
              <p>Escalation level {t.escalation_level}</p>
              {t.rating ? <p>Rated {t.rating}/5{t.rating_comment ? ` — “${t.rating_comment}”` : ""}</p> : null}
            </CardContent>
          </Card>
          {manage ? (
            <Card>
              <CardHeader><CardTitle>Update</CardTitle></CardHeader>
              <CardContent>
                <form action={updateTicket} className="grid gap-3">
                  <input type="hidden" name="id" value={id} />
                  <Field id="status" label="Status"><PickSelect id="status" name="status" options={TICKET_STATUSES} defaultValue={t.status} /></Field>
                  <Field id="priority" label="Priority"><PickSelect id="priority" name="priority" options={PRIORITIES} defaultValue={t.priority} /></Field>
                  <Field id="category_id" label="Category"><PickSelect id="category_id" name="category_id" options={(categories || []).map((c) => [c.id, c.name])} blank="Uncategorised" defaultValue={t.category_id || undefined} /></Field>
                  <Field id="assigned_to" label="Assigned to"><PickSelect id="assigned_to" name="assigned_to" options={staff.map((s) => [s.user_id, `${s.email} (${s.role})`])} blank="Unassigned" defaultValue={t.assigned_to || undefined} /></Field>
                  <SubmitButton >Save</SubmitButton>
                </form>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
