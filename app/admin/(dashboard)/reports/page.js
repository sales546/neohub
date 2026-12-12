import { requirePermission } from "@/lib/admin";
import { centreReport } from "@/lib/admin/reports";
import { scopedCentres } from "@/lib/admin/scope";
import { thisMonthIST } from "@/lib/admin/time";
import { inr } from "@/lib/billing";
import { Stat, StatGrid } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import ReportTable from "@/components/admin/ReportTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default async function ReportsPage({ searchParams }) {
  const sp = await searchParams;
  const month = /^\d{4}-\d{2}$/.test(sp.month || "") ? sp.month : thisMonthIST();
  const { supabase } = await requirePermission("reports.read");
  const { centres } = await scopedCentres(supabase);
  const rows = await centreReport(supabase, centres, month);
  const total = (k) => rows.reduce((s, r) => s + r[k], 0);
  return (
    <>
      <PageHeader title="Reports" description="Every centre side by side for the month: occupancy, revenue, collections, service and sales."
        actions={<Button asChild variant="outline"><a href={`/admin/print/board-pack?month=${month}`} target="_blank" rel="noreferrer">Board pack (PDF)</a></Button>} />
      <form className="flex gap-2"><Input type="month" name="month" defaultValue={month} className="w-44" aria-label="Month" /><Button type="submit" variant="outline">Show</Button></form>
      <StatGrid>
        <Stat label="MRR" value={inr(total("mrr"))} />
        <Stat label="Billed" value={inr(total("billed"))} />
        <Stat label="Collected" value={inr(total("collected"))} />
        <Stat label="Overdue" value={inr(total("overdue"))} />
      </StatGrid>
      <Card><CardContent className="overflow-x-auto"><ReportTable rows={rows} /></CardContent></Card>
    </>
  );
}
