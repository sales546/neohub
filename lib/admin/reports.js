import { occupancy } from "@/lib/admin/inventory";
import { balanceOf } from "@/lib/billing";

const NONE = ["00000000-0000-0000-0000-000000000000"];

/** One row per centre for the owner dashboard and board pack. Money from issued tax invoices; MRR from running contracts. */
export async function centreReport(supabase, centres, month) {
  const ids = centres.length ? centres.map((c) => c.id) : NONE;
  const start = `${month}-01`;
  const [{ data: units }, { data: allocs }, { data: contracts }, { data: invoices }, { data: payments }, { data: tickets }, { data: leads }] = await Promise.all([
    supabase.from("inventory_units").select("id, centre_id, kind, seats, status").in("centre_id", ids),
    supabase.from("inventory_allocations").select("inventory_unit_id, seats, starts_on, ends_on, status"),
    supabase.from("contracts").select("centre_id, monthly_rate, status, ends_on").in("centre_id", ids).in("status", ["active", "notice"]),
    supabase.from("invoices").select("centre_id, issue_date, due_date, status, total, amount_paid, tds_amount, credited_amount").in("centre_id", ids).eq("kind", "tax").not("number", "is", null).neq("status", "cancelled"),
    supabase.from("payments").select("amount, paid_on, method, invoices!inner(centre_id)").in("invoices.centre_id", ids).gte("paid_on", start),
    supabase.from("tickets").select("centre_id, status, rating").in("centre_id", ids),
    supabase.from("leads").select("centre_id, status, created_at").gte("created_at", `${start}T00:00:00+05:30`),
  ]);
  const monthOf = (d) => String(d).slice(0, 7);
  const today = new Date().toISOString().slice(0, 10);
  return centres.map((c) => {
    const inv = (invoices || []).filter((i) => i.centre_id === c.id);
    const t = (tickets || []).filter((x) => x.centre_id === c.id);
    const rated = t.filter((x) => x.rating);
    const l = (leads || []).filter((x) => x.centre_id === c.id);
    const occ = occupancy((units || []).filter((u) => u.centre_id === c.id), allocs || []);
    return {
      id: c.id, name: c.name, occupancy: occ.percent, seats: `${occ.taken}/${occ.total}`,
      mrr: (contracts || []).filter((k) => k.centre_id === c.id).reduce((s, k) => s + Number(k.monthly_rate), 0),
      billed: inv.filter((i) => monthOf(i.issue_date) === month).reduce((s, i) => s + Number(i.total), 0),
      collected: (payments || []).filter((p) => p.invoices.centre_id === c.id && monthOf(p.paid_on) === month && p.method !== "adjustment").reduce((s, p) => s + Number(p.amount), 0),
      outstanding: inv.filter((i) => ["issued", "partially_paid"].includes(i.status)).reduce((s, i) => s + balanceOf(i), 0),
      overdue: inv.filter((i) => ["issued", "partially_paid"].includes(i.status) && i.due_date < today).reduce((s, i) => s + balanceOf(i), 0),
      openTickets: t.filter((x) => !["resolved", "closed"].includes(x.status)).length,
      csat: rated.length ? (rated.reduce((s, x) => s + x.rating, 0) / rated.length).toFixed(1) : "—",
      leads: l.length, won: l.filter((x) => x.status === "won").length,
      renewals90: (contracts || []).filter((k) => k.centre_id === c.id && k.ends_on && k.ends_on <= new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10)).length,
    };
  });
}

export const REPORT_COLUMNS = [
  ["occupancy", "Occupancy", (r) => (r.occupancy == null ? "—" : `${r.occupancy}% (${r.seats})`)],
  ["mrr", "MRR", "inr"], ["billed", "Billed", "inr"], ["collected", "Collected", "inr"], ["outstanding", "Outstanding", "inr"], ["overdue", "Overdue", "inr"],
  ["openTickets", "Open tickets"], ["csat", "CSAT"], ["leads", "Leads"], ["won", "Won"], ["renewals90", "Renewals ≤90d"],
];
