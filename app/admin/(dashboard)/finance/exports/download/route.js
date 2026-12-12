import { requirePermission } from "@/lib/admin";
import { gstr1, salesRegister } from "@/lib/admin/exports";

const cell = (v) => {
  const s = String(v ?? "");
  return `"${(/^[=+@]/.test(s) || /^-[^\d]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
const csv = (lines) => lines.map((l) => l.map(cell).join(",")).join("\r\n");

export async function GET(req) {
  const url = new URL(req.url);
  const month = url.searchParams.get("month") || "";
  const kind = url.searchParams.get("kind");
  if (!/^\d{4}-\d{2}$/.test(month) || !["sales", "gstr1"].includes(kind)) return new Response("kind and month required", { status: 400 });
  const { supabase } = await requirePermission("billing.read");
  const rows = await salesRegister(supabase, month);
  let body;
  if (kind === "sales") {
    body = csv([["Voucher type", "Voucher no", "Date", "Party", "Party GSTIN", "Place of supply", "Taxable", "Exempt", "CGST", "SGST", "IGST", "Total", "Against invoice", "Our GSTIN"],
      ...rows.map((r) => [r.type, r.number, r.date, r.party, r.gstin, r.pos, r.taxable, r.exempt, r.cgst, r.sgst, r.igst, r.total, r.against, r.supplier])]);
  } else {
    const s = gstr1(rows);
    body = csv([["Section", "Recipient / place of supply", "Documents", "Taxable", "CGST", "SGST", "IGST"],
      ...[["B2B", s.b2b], ["B2C", s.b2c], ["Credit notes", s.notes]].flatMap(([name, list]) => list.map((g) => [name, g.key, g.count, g.taxable.toFixed(2), g.cgst.toFixed(2), g.sgst.toFixed(2), g.igst.toFixed(2)]))]);
  }
  return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="neohub-${kind}-${month}.csv"`, "Cache-Control": "no-store" } });
}
