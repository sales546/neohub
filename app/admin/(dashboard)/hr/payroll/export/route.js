import { requirePermission } from "@/lib/admin";
import { payrollRows } from "@/lib/admin/payrollRun";

const cell = (v) => {
  const s = String(v ?? "");
  // Quote, and defuse spreadsheet formulas.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export async function GET(req) {
  const month = new URL(req.url).searchParams.get("month") || "";
  if (!/^\d{4}-\d{2}$/.test(month)) return new Response("month=YYYY-MM required", { status: 400 });
  const { supabase } = await requirePermission("hr.read");
  const rows = await payrollRows(supabase, month);
  const lines = [["Employee", "Job title", "Monthly salary", "Days in month", "LOP days", "Payable", "Bank account", "IFSC", "PAN"],
    ...rows.map((r) => [r.name, r.job_title, r.salary, r.days, r.lop, r.payable, r.bank?.bank_account, r.bank?.ifsc, r.bank?.pan])];
  return new Response(lines.map((l) => l.map(cell).join(",")).join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="neohub-payroll-${month}.csv"`, "Cache-Control": "no-store" },
  });
}
