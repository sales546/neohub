import Link from "next/link";
import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { fmtDate, todayISTDate } from "@/lib/admin/time";
import { balanceOf, inr } from "@/lib/billing";
import { issueAllDrafts } from "./actions";
import { Notices, Stat, StatGrid } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import TabLinks from "@/components/admin/TabLinks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/rich-table";
import { SubmitButton } from "@/components/ui/form-fields";

const TABS = [["review", "Review queue"], ["unpaid", "Unpaid"], ["paid", "Paid"], ["proforma", "Proformas"], ["all", "All"]];

export default async function BillingPage({ searchParams }) {
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.tab) ? sp.tab : "unpaid";
  const { supabase, can } = await requirePermission("billing.read");
  const { ids, byId } = await scopedCentres(supabase);
  let q = supabase.from("invoices").select("*, companies(legal_name)").in("centre_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  if (tab === "review") q = q.in("status", ["draft", "on_hold"]);
  if (tab === "unpaid") q = q.in("status", ["issued", "partially_paid"]).eq("kind", "tax");
  if (tab === "paid") q = q.eq("status", "paid").eq("kind", "tax");
  if (tab === "proforma") q = q.eq("kind", "proforma").neq("status", "draft");
  const [{ data: rows }, { data: open }] = await Promise.all([
    q.order("issue_date", { ascending: false }).order("created_at", { ascending: false }).limit(500),
    supabase.from("invoices").select("status, due_date, total, amount_paid, tds_amount, credited_amount").in("centre_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]).in("status", ["draft", "on_hold", "issued", "partially_paid"]).eq("kind", "tax"),
  ]);
  const today = todayISTDate();
  const unpaid = (open || []).filter((i) => ["issued", "partially_paid"].includes(i.status));
  const overdue = unpaid.filter((i) => i.due_date < today);

  return (
    <>
      <PageHeader
        title="Invoices"
        description="Proformas, monthly GST invoices and credit notes. Drafts are reviewed, then issued with the next number."
        actions={
          <>
            {can("billing.manage") ? <Button asChild variant="outline"><Link href="/admin/billing/new">New invoice</Link></Button> : null}
            {can("billing.manage") ? <Button asChild><Link href="/admin/billing/run">Monthly billing run</Link></Button> : null}
          </>
        }
      />
      <Notices sp={sp} />
      <StatGrid>
        <Stat label="Waiting for review" value={(open || []).filter((i) => ["draft", "on_hold"].includes(i.status)).length} />
        <Stat label="Outstanding" money={unpaid.reduce((s, i) => s + balanceOf(i), 0)} hint={`${unpaid.length} invoices`} />
        <Stat label="Overdue" money={overdue.reduce((s, i) => s + balanceOf(i), 0)} hint={`${overdue.length} invoices past due`} />
        <Stat label="TDS deducted (open invoices)" money={unpaid.reduce((s, i) => s + Number(i.tds_amount), 0)} />
      </StatGrid>
      <TabLinks base="/admin/billing" tabs={TABS} active={tab} />
      {tab === "review" && can("billing.approve") && rows?.some((r) => r.status === "draft") ? (
        <form action={issueAllDrafts} className="flex items-center gap-3">
          <SubmitButton >Approve and issue all drafts</SubmitButton>
          <span className="text-sm text-muted-foreground">Drafts on hold are skipped.</span>
        </form>
      ) : null}
      <Card>
        <CardContent>
          {rows?.length ? (
            <Table>
              <TableHeader><TableRow><TableHead>Number</TableHead><TableHead>Client</TableHead><TableHead>Centre</TableHead><TableHead>Date</TableHead><TableHead>Due</TableHead><TableHead className="text-right">Total</TableHead><TableHead className="text-right">Balance</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell><Link className="font-medium hover:text-primary" href={`/admin/billing/${i.id}`}>{i.number || `Draft ${i.kind === "proforma" ? "proforma" : "invoice"}`}</Link></TableCell>
                    <TableCell>{i.companies?.legal_name}</TableCell>
                    <TableCell>{byId[i.centre_id]?.name}</TableCell>
                    <TableCell>{fmtDate(i.issue_date)}</TableCell>
                    <TableCell sort={i.due_date}>{fmtDate(i.due_date)} {["issued", "partially_paid"].includes(i.status) && i.due_date < today ? <Badge variant="destructive">overdue</Badge> : null}</TableCell>
                    <TableCell className="text-right tabular-nums">{inr(i.total)}</TableCell>
                    <TableCell className="text-right tabular-nums">{inr(balanceOf(i))}</TableCell>
                    <TableCell><StatusBadge status={i.status}>{i.status.replace("_", " ")}</StatusBadge></TableCell>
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
