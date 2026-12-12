import { fmtDateTime } from "@/lib/admin/time";
import { requirePortal } from "@/lib/portal";
import { toggleRsvp } from "../actions";
import { Notices } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function PortalCommunity({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePortal();
  const [{ data: events }, { data: rsvps }, { data: news }] = await Promise.all([
    supabase.from("events").select("*").gte("starts_at", new Date().toISOString()).order("starts_at"),
    supabase.from("event_rsvps").select("event_id"),
    supabase.from("announcements").select("*").order("published_at", { ascending: false }).limit(20),
  ]);
  const going = new Set((rsvps || []).map((r) => r.event_id));
  return (
    <>
      <PageHeader title="Community" description="Events and news from NeoHub." />
      <Notices sp={sp} />
      <div className="grid gap-4 md:grid-cols-2">
        {(events || []).map((e) => (
          <Card key={e.id}>
            <CardHeader><CardTitle>{e.title}</CardTitle><CardDescription>{fmtDateTime(e.starts_at)}{e.capacity ? ` · ${e.capacity} places` : ""}</CardDescription></CardHeader>
            <CardContent className="grid gap-3 text-sm">
              {e.description ? <p className="whitespace-pre-wrap">{e.description}</p> : null}
              <form action={toggleRsvp}><input type="hidden" name="event_id" value={e.id} /><input type="hidden" name="going" value={going.has(e.id) ? "0" : "1"} />
                <Button type="submit" size="sm" variant={going.has(e.id) ? "outline" : "default"}>{going.has(e.id) ? "You're going · cancel" : "I'll attend"}</Button></form>
            </CardContent>
          </Card>
        ))}
        {!(events || []).length ? <p className="text-sm text-muted-foreground">No upcoming events.</p> : null}
      </div>
      <Card>
        <CardHeader><CardTitle>Announcements</CardTitle></CardHeader>
        <CardContent className="grid gap-4 text-sm">
          {(news || []).map((n) => <div key={n.id}><p className="font-medium">{n.title} <span className="text-xs font-normal text-muted-foreground">{fmtDateTime(n.published_at)}</span></p><p className="whitespace-pre-wrap">{n.body}</p></div>)}
        </CardContent>
      </Card>
    </>
  );
}
