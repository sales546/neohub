"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { back, friendly, isDate, isId, num, optText, text } from "@/lib/admin/form";
import { getSettings } from "@/lib/admin/settings";
import { addDays } from "@/lib/billing";
import { todayISTDate } from "@/lib/admin/time";

const path = (id) => `/admin/quotes/${id}`;

export async function createQuote(fd) {
  const { supabase } = await requirePermission("crm.quote.manage");
  const centre = text(fd, "centre_id", 36);
  const client = text(fd, "client_name", 160);
  if (!isId(centre) || !client) back("/admin/quotes/new", "Pick a centre and enter the client name.");
  const lead = text(fd, "lead_id", 36);
  const company = text(fd, "company_id", 36);
  const { data, error } = await supabase.from("quotes").insert({
    centre_id: centre, client_name: client, lead_id: isId(lead) ? lead : null, company_id: isId(company) ? company : null,
    valid_until: addDays(todayISTDate(), 15),
  }).select("id").single();
  if (error) back("/admin/quotes/new", friendly(error));
  redirect(path(data.id));
}

async function load(supabase, id) {
  const { data } = await supabase.from("quotes").select("*").eq("id", id).maybeSingle();
  if (!data) back("/admin/quotes", "Unknown quote.");
  if (!["draft", "pending_approval"].includes(data.status)) back(path(id), "Only draft quotes can be edited.");
  return data;
}

export async function addQuoteItem(fd) {
  const { supabase } = await requirePermission("crm.quote.manage");
  const id = text(fd, "id", 36);
  const q = await load(supabase, id);
  const unitId = text(fd, "unit_id", 36);
  let description = text(fd, "description", 200);
  const seats = num(fd, "seats") || 1;
  let rate = num(fd, "rate");
  if (isId(unitId)) {
    const { data: unit } = await supabase.from("inventory_units").select("code, kind, monthly_rate").eq("id", unitId).eq("centre_id", q.centre_id).maybeSingle();
    if (!unit) back(path(id), "That unit isn't at this centre.");
    description ||= `${unit.kind.replace("_", " ")} ${unit.code}`;
    if (rate === null) rate = Number(unit.monthly_rate || 0);
  }
  if (!description || rate === null || Number.isNaN(rate) || Number.isNaN(seats)) back(path(id), "Enter a description and a monthly rate.");
  const items = [...q.items, { description, unit_id: isId(unitId) ? unitId : null, seats, rate }];
  const { error } = await supabase.from("quotes").update({ items }).eq("id", id);
  revalidatePath(path(id));
  back(path(id), friendly(error));
}

export async function removeQuoteItem(fd) {
  const { supabase } = await requirePermission("crm.quote.manage");
  const id = text(fd, "id", 36);
  const q = await load(supabase, id);
  const index = Number(text(fd, "index", 4));
  const { error } = await supabase.from("quotes").update({ items: q.items.filter((_, i) => i !== index) }).eq("id", id);
  back(path(id), friendly(error));
}

export async function saveQuoteTerms(fd) {
  const { supabase } = await requirePermission("crm.quote.manage");
  const id = text(fd, "id", 36);
  await load(supabase, id);
  const pct = num(fd, "discount_pct") ?? 0;
  const valid = text(fd, "valid_until", 10);
  if (Number.isNaN(pct) || pct > 100) back(path(id), "Discount must be between 0 and 100.");
  const { error } = await supabase.from("quotes").update({
    discount_pct: pct, valid_until: isDate(valid) ? valid : null, notes: optText(fd, "notes", 2000), status: "draft", approved_by: null,
  }).eq("id", id);
  back(path(id), friendly(error), error ? undefined : "Saved.");
}

/** draft -> approved (small discount) or pending_approval; approver -> approved; then sent / accepted / rejected. */
export async function moveQuote(fd) {
  const { supabase, user, can } = await requirePermission("crm.quote.manage");
  const id = text(fd, "id", 36);
  const to = text(fd, "to", 20);
  const { data: q } = await supabase.from("quotes").select("*").eq("id", id).maybeSingle();
  if (!q) back("/admin/quotes", "Unknown quote.");
  const { discount_approval_pct: limit } = await getSettings(supabase, "billing");
  let change;
  if (to === "submit") {
    if (!q.items.length) back(path(id), "Add at least one item.");
    change = Number(q.discount_pct) > Number(limit) ? { status: "pending_approval" } : { status: "approved" };
  } else if (to === "approve") {
    if (!can("crm.discount.approve")) back(path(id), "Only approvers can approve this discount.");
    change = { status: "approved", approved_by: user.id };
  } else if (["sent", "accepted", "rejected"].includes(to)) {
    if (!["approved", "sent"].includes(q.status)) back(path(id), "Approve the quote first.");
    change = { status: to };
  } else back(path(id), "Unknown step.");
  const { error } = await supabase.from("quotes").update(change).eq("id", id);
  if (!error && to === "sent" && q.lead_id) await supabase.from("leads").update({ status: "quote_sent" }).eq("id", q.lead_id).in("status", ["new", "contacted", "tour_booked", "toured"]);
  revalidatePath(path(id));
  back(path(id), friendly(error));
}
