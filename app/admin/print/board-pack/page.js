import { requirePermission } from "@/lib/admin";
import { centreReport } from "@/lib/admin/reports";
import { scopedCentres } from "@/lib/admin/scope";
import { fmtDateTime, thisMonthIST } from "@/lib/admin/time";
import PrintSheet from "@/components/admin/PrintSheet";
import ReportTable from "@/components/admin/ReportTable";

export default async function BoardPack({ searchParams }) {
  const sp = await searchParams;
  const month = /^\d{4}-\d{2}$/.test(sp.month || "") ? sp.month : thisMonthIST();
  const { supabase } = await requirePermission("reports.read");
  const { centres } = await scopedCentres(supabase);
  const rows = await centreReport(supabase, centres, month);
  return (
    <PrintSheet>
      <h1 className="text-xl font-semibold">NeoHub board pack · {new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}</h1>
      <p className="mb-6 text-xs text-gray-600">Generated {fmtDateTime(new Date().toISOString())}. MRR is the sum of running contracts; money figures are from issued tax invoices.</p>
      <ReportTable rows={rows} />
    </PrintSheet>
  );
}
