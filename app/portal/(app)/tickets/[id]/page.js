import { notFound } from "next/navigation";
import { fmtDateTime } from "@/lib/admin/time";
import { requirePortal } from "@/lib/portal";
import { rateTicket, replyTicket } from "../../actions";
import { Field, Notices, PickSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default async function PortalTicket({ params, searchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase } = await requirePortal();
  const { data: t } = await supabase.from("tickets").select("*").eq("id", id).maybeSingle();
  if (!t) notFound();
  const { data: events } = await supabase.from("ticket_events").select("id, body, author_kind, kind, created_at").eq("ticket_id", id).order("created_at");
  return (
    <>
      <PageHeader title={`#${t.number} · ${t.subject}`} description={`Opened ${fmtDateTime(t.created_at)}`} actions={<StatusBadge status={t.status}>{t.status.replace(/_/g, " ")}</StatusBadge>} />
      <Notices sp={sp} />
      <div className="grid gap-3">
        {(events || []).map((e) => (
          <div key={e.id} className={`rounded-lg border p-3 text-sm ${e.author_kind === "client" ? "bg-card" : "bg-primary/5"} ${e.kind !== "comment" ? "py-2 text-xs text-muted-foreground" : ""}`}>
            <p className="mb-1 text-xs text-muted-foreground">{e.author_kind === "client" ? "You" : "NeoHub"} · {fmtDateTime(e.created_at)}</p>
            <p className="whitespace-pre-wrap">{e.body}</p>
          </div>
        ))}
      </div>
      {t.status !== "closed" ? (
        <Card>
          <CardContent className="pt-6">
            <form action={replyTicket} className="grid gap-3">
              <input type="hidden" name="id" value={id} />
              <Textarea name="body" rows={4} placeholder={t.status === "resolved" ? "Not fixed? Reply to reopen." : "Add a message"} aria-label="Message" />
              <Button type="submit" className="justify-self-start">Send</Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
      {["resolved", "closed"].includes(t.status) && !t.rating ? (
        <Card>
          <CardHeader><CardTitle>How did we do?</CardTitle></CardHeader>
          <CardContent>
            <form action={rateTicket} className="grid gap-3 md:grid-cols-[160px_1fr_auto]">
              <input type="hidden" name="id" value={id} />
              <Field id="rating" label="Rating"><PickSelect id="rating" name="rating" options={[["5", "★★★★★ Great"], ["4", "★★★★ Good"], ["3", "★★★ OK"], ["2", "★★ Poor"], ["1", "★ Bad"]]} /></Field>
              <Field id="comment" label="Comment (optional)"><Input id="comment" name="comment" /></Field>
              <Button type="submit" className="self-end">Submit</Button>
            </form>
          </CardContent>
        </Card>
      ) : t.rating ? <p className="text-sm text-muted-foreground">You rated this {t.rating}/5. Thank you.</p> : null}
    </>
  );
}
