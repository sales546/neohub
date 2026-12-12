import Link from "next/link";
import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { fmtDate } from "@/lib/admin/time";
import { inr } from "@/lib/billing";
import { markTdsCertificate } from "./actions";
import { Notices, Stat, StatGrid } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import TabLinks from "@/components/admin/TabLinks";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const TABS = [["received", "Payments received"], ["tds", "TDS ledger"]];
const quarter = (d) => { const m = Number(d.slice(5, 7)); const y = Number(d.slice(0, 4)); const fy = m >= 4 ? y : y - 1; return `FY${String(fy).slice(2)}-${String(fy + 1).slice(2)} Q${m >= 4 ? Math.ceil((m - 3) / 3) : 4}`; };

export default async function PaymentsPage({ searchParams }) {
  const sp = await searchParams;
  const tab = sp.tab === "tds" ? "tds" : "received";
  const { supabase, can } = await requirePermission("billing.read");
  const { ids } = await scopedCentres(supabase);
  const { data } = await supabase.from("payments").select("*, invoices!inner(id, number, centre_id, companies(legal_name))")
    .in("invoices.centre_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]).order("paid_on", { ascending: false }).limit(1000);
  const rows = (data || []).filter((p) => (tab === "tds" ? Number(p.tds_amount) > 0 : p.method !== "adjustment"));
  const month = new Date().toISOString().slice(0, 7);
  const cash = (data || []).filter((p) => p.method !== "adjustment");
  const pending = (data || []).filter((p) => Number(p.tds_amount) > 0 && !p.tds_certificate_received);

  return (
    <>
      <PageHeader title="Payments & TDS" description="Money received against invoices, and TDS clients deducted. Collect Form 16A for every quarter." />
      <Notices sp={sp} />
      <StatGrid>
        <Stat label="Collected this month" value={inr(cash.filter((p) => p.paid_on.startsWith(month)).reduce((s, p) => s + Number(p.amount), 0))} />
        <Stat label="TDS deducted (all time)" value={inr((data || []).reduce((s, p) => s + Number(p.tds_amount), 0))} />
        <Stat label="TDS certificates pending" value={pending.length} hint={inr(pending.reduce((s, p) => s + Number(p.tds_amount), 0))} />
        <Stat label="Online (Razorpay)" value={inr(cash.filter((p) => p.method === "razorpay").reduce((s, p) => s + Number(p.amount), 0))} />
      </StatGrid>
      <TabLinks base="/admin/payments" tabs={TABS} active={tab} />
      <Card>
        <CardContent>
          {rows.length ? (
            <Table>
              <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Client</TableHead><TableHead>Invoice</TableHead>{tab === "tds" ? <><TableHead>Quarter</TableHead><TableHead className="text-right">TDS</TableHead><TableHead>Form 16A</TableHead></> : <><TableHead>Method</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">TDS</TableHead></>}</TableRow></TableHeader>
              <TableBody>
                {rows.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{fmtDate(p.paid_on)}</TableCell>
                    <TableCell>{p.invoices?.companies?.legal_name}</TableCell>
                    <TableCell><Link className="hover:text-primary" href={`/admin/billing/${p.invoices?.id}`}>{p.invoices?.number}</Link></TableCell>
                    {tab === "tds" ? (
                      <>
                        <TableCell>{quarter(p.paid_on)}</TableCell>
                        <TableCell className="text-right tabular-nums">{inr(p.tds_amount)}</TableCell>
                        <TableCell>
                          {p.tds_certificate_received ? "Received" : can("payments.manage") ? (
                            <form action={markTdsCertificate}><input type="hidden" name="id" value={p.id} /><Button size="sm" variant="outline" type="submit">Mark received</Button></form>
                          ) : "Pending"}
                        </TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell className="capitalize">{p.method}{p.reference ? ` · ${p.reference}` : ""}</TableCell>
                        <TableCell className="text-right tabular-nums">{inr(p.amount)}</TableCell>
                        <TableCell className="text-right tabular-nums">{Number(p.tds_amount) ? inr(p.tds_amount) : "—"}</TableCell>
                      </>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <p className="py-8 text-center text-sm text-muted-foreground">Nothing here yet.</p>}
        </CardContent>
      </Card>
    </>
  );
}
