import Link from "next/link";
import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { planLabel } from "@/lib/admin/contracts";
import { fmtDate, todayISTDate } from "@/lib/admin/time";
import { addDays, inr } from "@/lib/billing";
import { Stat, StatGrid } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import TabLinks from "@/components/admin/TabLinks";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/rich-table";

const TABS = [["running", "Running"], ["renewals", "Renewals due (60 days)"], ["draft", "Drafts"], ["ended", "Ended"]];

export default async function ContractsPage({ searchParams }) {
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.tab) ? sp.tab : "running";
  const { supabase } = await requirePermission("contracts.read");
  const { ids, byId } = await scopedCentres(supabase);
  const today = todayISTDate();
  const { data: all } = await supabase.from("contracts").select("*, companies(legal_name)")
    .in("centre_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]).order("starts_on", { ascending: false }).limit(1000);
  const rows = all || [];
  const running = rows.filter((k) => ["active", "notice"].includes(k.status));
  const renewals = running.filter((k) => k.ends_on && k.ends_on <= addDays(today, 60));
  const shown = { running, renewals, draft: rows.filter((k) => k.status === "draft"), ended: rows.filter((k) => k.status === "ended") }[tab];

  return (
    <>
      <PageHeader title="Contracts" description="Seats, rate, lock-in, notice, escalation and deposit per client. Active contracts are billed monthly." />
      <StatGrid>
        <Stat label="Running contracts" value={running.length} />
        <Stat label="Monthly recurring revenue" money={running.reduce((s, k) => s + Number(k.monthly_rate), 0)} hint="Before GST" />
        <Stat label="Renewals in 60 days" value={renewals.length} />
        <Stat label="Deposits held" money={rows.filter((k) => k.deposit_received_on && !k.deposit_refunded_on).reduce((s, k) => s + Number(k.deposit_amount), 0)} hint="Liability, not revenue" />
      </StatGrid>
      <TabLinks base="/admin/contracts" tabs={TABS} active={tab} />
      <Card>
        <CardContent>
          {shown.length ? (
            <Table>
              <TableHeader><TableRow><TableHead>Client</TableHead><TableHead>Plan</TableHead><TableHead>Centre</TableHead><TableHead className="text-right">Monthly</TableHead><TableHead>Term</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                {shown.map((k) => (
                  <TableRow key={k.id}>
                    <TableCell><Link className="font-medium hover:text-primary" href={`/admin/contracts/${k.id}`}>{k.companies?.legal_name}</Link></TableCell>
                    <TableCell>{planLabel(k.plan)} · {k.seats}</TableCell>
                    <TableCell>{byId[k.centre_id]?.name}</TableCell>
                    <TableCell className="text-right tabular-nums">{inr(k.monthly_rate)}</TableCell>
                    <TableCell sort={k.starts_on}>
                      {fmtDate(k.starts_on)} → {k.ends_on ? fmtDate(k.ends_on) : "open"}
                      {k.ends_on && k.ends_on <= addDays(today, 30) && k.status !== "ended" ? <Badge variant="destructive" className="ml-2">ends soon</Badge> : null}
                    </TableCell>
                    <TableCell><StatusBadge status={k.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <p className="py-8 text-center text-sm text-muted-foreground">Nothing here.</p>}
        </CardContent>
      </Card>
    </>
  );
}
