import { GST_STATES } from "@/lib/billing";

/** Issued tax invoices and credit notes of a month, as sales-register rows. */
export async function salesRegister(supabase, month) {
  const start = `${month}-01`;
  const end = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);
  const [{ data: inv }, { data: cn }] = await Promise.all([
    supabase.from("invoices").select("number, issue_date, place_of_supply, subtotal, non_taxable, cgst, sgst, igst, round_off, total, status, companies(legal_name, gstin), gst_registrations(gstin)")
      .eq("kind", "tax").not("number", "is", null).gte("issue_date", start).lte("issue_date", end).order("number"),
    supabase.from("credit_notes").select("number, issue_date, taxable, tax, total, reason, invoices!inner(number, place_of_supply, igst, companies(legal_name, gstin))")
      .gte("issue_date", start).lte("issue_date", end).order("number"),
  ]);
  const rows = (inv || []).map((i) => ({
    type: i.status === "cancelled" ? "Cancelled" : "Invoice", number: i.number, date: i.issue_date, party: i.companies?.legal_name, gstin: i.companies?.gstin || "",
    pos: `${i.place_of_supply}-${GST_STATES[i.place_of_supply] || ""}`, taxable: i.status === "cancelled" ? 0 : Number(i.subtotal), exempt: i.status === "cancelled" ? 0 : Number(i.non_taxable),
    cgst: i.status === "cancelled" ? 0 : Number(i.cgst), sgst: i.status === "cancelled" ? 0 : Number(i.sgst), igst: i.status === "cancelled" ? 0 : Number(i.igst),
    total: i.status === "cancelled" ? 0 : Number(i.total), against: "", supplier: i.gst_registrations?.gstin || "",
  }));
  for (const c of cn || []) {
    const inter = Number(c.invoices.igst) > 0;
    const half = Math.round(Number(c.tax) * 50) / 100;
    rows.push({
      type: "Credit note", number: c.number, date: c.issue_date, party: c.invoices.companies?.legal_name, gstin: c.invoices.companies?.gstin || "",
      pos: `${c.invoices.place_of_supply}-${GST_STATES[c.invoices.place_of_supply] || ""}`, taxable: -Number(c.taxable), exempt: 0,
      cgst: inter ? 0 : -half, sgst: inter ? 0 : -(Number(c.tax) - half), igst: inter ? -Number(c.tax) : 0, total: -Number(c.total), against: c.invoices.number, supplier: "",
    });
  }
  return rows;
}

/** GSTR-1 style summary: B2B by recipient GSTIN, B2C by place of supply, credit notes separately. */
export function gstr1(rows) {
  const add = (map, key, r) => {
    const g = map.get(key) || { key, count: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
    g.count++; g.taxable += r.taxable; g.cgst += r.cgst; g.sgst += r.sgst; g.igst += r.igst;
    map.set(key, g);
  };
  const b2b = new Map(); const b2c = new Map(); const notes = new Map();
  for (const r of rows) {
    if (r.type === "Cancelled") continue;
    if (r.type === "Credit note") add(notes, r.gstin || r.pos, r);
    else if (r.gstin) add(b2b, `${r.gstin} · ${r.party}`, r);
    else add(b2c, r.pos, r);
  }
  return { b2b: [...b2b.values()], b2c: [...b2c.values()], notes: [...notes.values()] };
}
