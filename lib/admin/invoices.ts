import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, invoiceTotals, type Line } from "@/lib/billing";
import { getSettings } from "@/lib/admin/settings";

export const INVOICE_SELECT =
  "*, companies(legal_name, gstin, billing_address), centres(name), gst_registrations(gstin, state, state_code, registered_address, legal_entities(name, pan))";

type Draft = {
  companyId: string;
  centreId: string;
  kind: "tax" | "proforma";
  contractId?: string | null;
  issueDate: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  lines: Line[];
  notes?: string | null;
};

/** Supplier GST registration comes from the centre; place of supply from the client's state. */
export async function createDraftInvoice(supabase: SupabaseClient, d: Draft) {
  const [{ data: centre }, { data: company }, settings] = await Promise.all([
    supabase.from("centres").select("gst_registration_id, gst_registrations(state_code)").eq("id", d.centreId).maybeSingle(),
    supabase.from("companies").select("state_code").eq("id", d.companyId).maybeSingle(),
    getSettings(supabase, "billing"),
  ]);
  if (!company) return { error: { message: "Unknown client." } };
  const supplier = (centre?.gst_registrations as { state_code?: string } | null)?.state_code ?? null;
  const lines = d.lines.map((l) => ({ ...l, sac: l.taxable === false ? null : l.sac ?? settings.sac }));
  const t = invoiceTotals(lines, Number(settings.gst_rate), supplier, company.state_code);
  const { data: inv, error } = await supabase
    .from("invoices")
    .insert({
      kind: d.kind, company_id: d.companyId, centre_id: d.centreId, contract_id: d.contractId ?? null,
      gst_registration_id: centre?.gst_registration_id ?? null, issue_date: d.issueDate, due_date: addDays(d.issueDate, Number(settings.due_days)),
      period_start: d.periodStart ?? null, period_end: d.periodEnd ?? null, supplier_state_code: supplier, place_of_supply: company.state_code,
      ...t, notes: d.notes ?? null,
    })
    .select("id")
    .single();
  if (error) return { error };
  const { error: lineErr } = await supabase.from("invoice_lines").insert(
    lines.map((l, position) => ({
      invoice_id: inv.id, description: l.description, sac: l.sac, quantity: l.quantity, rate: l.rate,
      amount: l.amount ?? Math.round(l.quantity * l.rate * 100) / 100, taxable: l.taxable !== false, position,
    })),
  );
  return lineErr ? { error: lineErr } : { id: inv.id as string };
}

/** Re-total a draft after its lines change. */
export async function recalcDraft(supabase: SupabaseClient, invoiceId: string) {
  const [{ data: inv }, { data: lines }, settings] = await Promise.all([
    supabase.from("invoices").select("supplier_state_code, place_of_supply").eq("id", invoiceId).maybeSingle(),
    supabase.from("invoice_lines").select("description, quantity, rate, amount, taxable").eq("invoice_id", invoiceId),
    getSettings(supabase, "billing"),
  ]);
  if (!inv) return { error: { message: "Unknown invoice." } };
  const t = invoiceTotals((lines || []).map((l) => ({ ...l, amount: Number(l.amount) })), Number(settings.gst_rate), inv.supplier_state_code, inv.place_of_supply);
  return supabase.from("invoices").update(t).eq("id", invoiceId);
}
