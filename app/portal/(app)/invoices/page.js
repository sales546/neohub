import Link from "next/link";
import { fmtDate } from "@/lib/admin/time";
import { balanceOf, inr } from "@/lib/billing";
import { requirePortal } from "@/lib/portal";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function PortalInvoices() {
  const { supabase } = await requirePortal();
  const { data } = await supabase.from("invoices").select("id, number, kind, issue_date, due_date, total, amount_paid, tds_amount, credited_amount, status").order("issue_date", { ascending: false });
  return (
    <>
      <PageHeader title="Invoices" description="Download GST invoices and see what's outstanding." />
      <Card>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Number</TableHead><TableHead>Date</TableHead><TableHead>Due</TableHead><TableHead className="text-right">Total</TableHead><TableHead className="text-right">Balance</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {(data || []).map((i) => (
                <TableRow key={i.id}>
                  <TableCell><Link className="font-medium hover:text-primary" href={`/portal/invoices/${i.id}`}>{i.number}</Link>{i.kind === "proforma" ? <span className="ml-1 text-xs text-muted-foreground">proforma</span> : null}</TableCell>
                  <TableCell>{fmtDate(i.issue_date)}</TableCell>
                  <TableCell>{fmtDate(i.due_date)}</TableCell>
                  <TableCell className="text-right tabular-nums">{inr(i.total)}</TableCell>
                  <TableCell className="text-right tabular-nums">{["issued", "partially_paid"].includes(i.status) ? inr(balanceOf(i)) : "—"}</TableCell>
                  <TableCell><StatusBadge status={i.status}>{i.status.replace("_", " ")}</StatusBadge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
