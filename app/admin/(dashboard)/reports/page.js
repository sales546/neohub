import { requirePermission } from "@/lib/admin";
import { centreReport } from "@/lib/admin/reports";
import { scopedCentres } from "@/lib/admin/scope";
import { thisMonthIST } from "@/lib/admin/time";
import { MonthSelect, RUPEES, Stat, StatGrid } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import ReportTable from "@/components/admin/ReportTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { View } from "@/components/ui/dashboard-blocks";
import { CompareBars, RingCard } from "@/components/ui/dashboard-charts";
import FilterForm from "@/components/admin/FilterForm";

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
      <FilterForm><MonthSelect value={month} /></FilterForm>
      <StatGrid>
        <Stat label="MRR" money={total("mrr")} />
        <Stat label="Billed" money={total("billed")} />
        <Stat label="Collected" money={total("collected")} />
        <Stat label="Overdue" money={total("overdue")} />
      </StatGrid>
      {rows.length ? (
        <View className="grid gap-3 md:gap-4 xl:grid-cols-[2fr_1fr]">
          <CompareBars title="Billed and collected by centre" now="Collected" before="Billed" rows={rows.map((r) => ({ label: r.name, now: r.collected, before: r.billed }))} format={RUPEES} locale="en-IN" />
          <RingCard title="Monthly revenue by centre" totalLabel="All centres" slices={rows.map((r) => ({ id: r.id, name: r.name, value: r.mrr }))} format={{ ...RUPEES, notation: "compact" }} locale="en-IN" />
        </View>
      ) : null}
      <Card><CardContent className="overflow-x-auto"><ReportTable rows={rows} /></CardContent></Card>
    </>
  );
}
