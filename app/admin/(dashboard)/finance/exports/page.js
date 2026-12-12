import { requirePermission } from "@/lib/admin";
import { gstr1, salesRegister } from "@/lib/admin/exports";
import { thisMonthIST } from "@/lib/admin/time";
import { inr } from "@/lib/billing";
import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function Summary({ title, rows }) {
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent>
        {rows.length ? (
          <Table>
            <TableHeader><TableRow><TableHead /><TableHead className="text-right">Docs</TableHead><TableHead className="text-right">Taxable</TableHead><TableHead className="text-right">CGST</TableHead><TableHead className="text-right">SGST</TableHead><TableHead className="text-right">IGST</TableHead></TableRow></TableHeader>
            <TableBody>{rows.map((r) => <TableRow key={r.key}><TableCell className="whitespace-normal">{r.key}</TableCell><TableCell className="text-right">{r.count}</TableCell>{["taxable", "cgst", "sgst", "igst"].map((k) => <TableCell key={k} className="text-right tabular-nums">{inr(r[k])}</TableCell>)}</TableRow>)}</TableBody>
          </Table>
        ) : <p className="text-sm text-muted-foreground">None.</p>}
      </CardContent>
    </Card>
  );
}

export default async function ExportsPage({ searchParams }) {
  const sp = await searchParams;
  const month = /^\d{4}-\d{2}$/.test(sp.month || "") ? sp.month : thisMonthIST();
  const { supabase } = await requirePermission("billing.read");
  const summary = gstr1(await salesRegister(supabase, month));
  return (
    <>
      <PageHeader title="Accounting exports" description="Sales register for Tally and a GSTR-1 summary for your CA. Check the summary against the GST portal before filing."
        actions={<>
          <Button asChild variant="outline"><a href={`/admin/finance/exports/download?kind=sales&month=${month}`}>Sales register (CSV)</a></Button>
          <Button asChild variant="outline"><a href={`/admin/finance/exports/download?kind=gstr1&month=${month}`}>GSTR-1 summary (CSV)</a></Button>
        </>} />
      <form className="flex gap-2"><Input type="month" name="month" defaultValue={month} className="w-44" aria-label="Month" /><Button type="submit" variant="outline">Show</Button></form>
      <Summary title="B2B (registered clients)" rows={summary.b2b} />
      <Summary title="B2C (unregistered, by place of supply)" rows={summary.b2c} />
      <Summary title="Credit notes" rows={summary.notes} />
    </>
  );
}
