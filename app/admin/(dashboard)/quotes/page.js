import Link from "next/link";
import { Plus } from "lucide-react";
import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { quoteTotals } from "@/lib/admin/quotes";
import { getSettings } from "@/lib/admin/settings";
import { fmtDate } from "@/lib/admin/time";
import { inr } from "@/lib/billing";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/rich-table";

export default async function QuotesPage() {
  const { supabase } = await requirePermission("crm.quote.manage");
  const { ids, byId } = await scopedCentres(supabase);
  const [{ data: quotes }, settings] = await Promise.all([
    supabase.from("quotes").select("*").in("centre_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]).order("created_at", { ascending: false }).limit(200),
    getSettings(supabase, "billing"),
  ]);
  return (
    <>
      <PageHeader title="Quotes" description="Price proposals built from real inventory. Big discounts wait for an approver."
        actions={<Button asChild><Link href="/admin/quotes/new"><Plus /> New quote</Link></Button>} />
      <Card>
        <CardContent>
          {quotes?.length ? (
            <Table>
              <TableHeader><TableRow><TableHead>Client</TableHead><TableHead>Centre</TableHead><TableHead className="text-right">Monthly (with GST)</TableHead><TableHead>Discount</TableHead><TableHead>Valid until</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                {quotes.map((q) => (
                  <TableRow key={q.id}>
                    <TableCell><Link className="font-medium hover:text-primary" href={`/admin/quotes/${q.id}`}>{q.client_name}</Link></TableCell>
                    <TableCell>{byId[q.centre_id]?.name}</TableCell>
                    <TableCell className="text-right tabular-nums">{inr(quoteTotals(q.items, q.discount_pct, settings.gst_rate).total)}</TableCell>
                    <TableCell>{Number(q.discount_pct)}%</TableCell>
                    <TableCell>{fmtDate(q.valid_until)}</TableCell>
                    <TableCell><StatusBadge status={q.status}>{q.status.replace("_", " ")}</StatusBadge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <p className="py-8 text-center text-sm text-muted-foreground">No quotes yet.</p>}
        </CardContent>
      </Card>
    </>
  );
}
