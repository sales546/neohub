import Link from "next/link";
import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { fmtDateTime } from "@/lib/admin/time";
import { slaState } from "@/lib/sla";
import { Notices, Stat, StatGrid } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import TabLinks from "@/components/admin/TabLinks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/rich-table";

const TABS = [["open", "Open"], ["mine", "Assigned to me"], ["breached", "SLA breached"], ["waiting", "Waiting on client"], ["done", "Resolved"]];
const SLA_TONE = { breached: "destructive", warning: "secondary", ok: "outline", met: "outline", none: "outline" };

export default async function TicketsPage({ searchParams }) {
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.tab) ? sp.tab : "open";
  const { supabase, user, can } = await requirePermission("tickets.read");
  const { ids, byId } = await scopedCentres(supabase);
  const { data } = await supabase.from("tickets").select("*, companies(legal_name), ticket_categories(name)")
    .in("centre_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]).order("created_at", { ascending: false }).limit(500);
  const now = new Date();
  const all = (data || []).map((t) => {
    const live = ["open", "in_progress"].includes(t.status) && !t.paused_at;
    const state = live ? (t.first_responded_at ? slaState(t.resolution_due, null, t.created_at, now) : slaState(t.first_response_due, null, t.created_at, now)) : t.resolved_at ? slaState(t.resolution_due, t.resolved_at, t.created_at, now) : "none";
    return { ...t, sla: state };
  });
  const open = all.filter((t) => !["resolved", "closed"].includes(t.status));
  const rows = {
    open, mine: open.filter((t) => t.assigned_to === user.id), breached: open.filter((t) => t.sla === "breached"),
    waiting: open.filter((t) => t.status === "waiting_on_client"), done: all.filter((t) => ["resolved", "closed"].includes(t.status)),
  }[tab];
  const rated = all.filter((t) => t.rating);

  return (
    <>
      <PageHeader title="Tickets" description="Client requests from the portal, email, front desk and WhatsApp, with SLA timers."
        actions={can("tickets.manage") ? <Button asChild><Link href="/admin/tickets/new">New ticket</Link></Button> : null} />
      <Notices sp={sp} />
      <StatGrid>
        <Stat label="Open" value={open.length} />
        <Stat label="SLA breached" value={open.filter((t) => t.sla === "breached").length} />
        <Stat label="Urgent" value={open.filter((t) => t.priority === "urgent").length} />
        <Stat label="Avg rating" value={rated.length ? (rated.reduce((s, t) => s + t.rating, 0) / rated.length).toFixed(1) : "—"} hint={`${rated.length} rated`} />
      </StatGrid>
      <TabLinks base="/admin/tickets" tabs={TABS} active={tab} />
      <Card>
        <CardContent>
          {rows.length ? (
            <Table>
              <TableHeader><TableRow><TableHead>#</TableHead><TableHead>Subject</TableHead><TableHead>Client / centre</TableHead><TableHead>Priority</TableHead><TableHead>Status</TableHead><TableHead>SLA</TableHead><TableHead>Opened</TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>{t.number}</TableCell>
                    <TableCell className="max-w-72 whitespace-normal"><Link className="font-medium hover:text-primary" href={`/admin/tickets/${t.id}`}>{t.subject}</Link><div className="text-xs text-muted-foreground">{t.ticket_categories?.name || "Uncategorised"} · {t.source.replace("_", " ")}{t.escalation_level > 1 ? ` · L${t.escalation_level}` : ""}</div></TableCell>
                    <TableCell>{t.companies?.legal_name || t.requester_name || "—"}<div className="text-xs text-muted-foreground">{byId[t.centre_id]?.name}</div></TableCell>
                    <TableCell className="capitalize">{t.priority}</TableCell>
                    <TableCell><StatusBadge status={t.status}>{t.status.replace(/_/g, " ")}</StatusBadge></TableCell>
                    <TableCell>{t.sla === "none" ? "—" : <Badge variant={SLA_TONE[t.sla]}>{t.sla}</Badge>}</TableCell>
                    <TableCell sort={t.created_at}>{fmtDateTime(t.created_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <p className="py-8 text-center text-sm text-muted-foreground">No tickets here.</p>}
        </CardContent>
      </Card>
    </>
  );
}
