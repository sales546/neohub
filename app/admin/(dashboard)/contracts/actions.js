"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { back, friendly, isDate, isId, num, optText, text } from "@/lib/admin/form";
import { createDraftInvoice } from "@/lib/admin/invoices";
import { PLANS, planLabel } from "@/lib/admin/contracts";
import { todayISTDate } from "@/lib/admin/time";
import { addDays, contractLines, escalatedRate, monthPeriod } from "@/lib/billing";
import { getSettings } from "@/lib/admin/settings";

const path = (id) => `/admin/contracts/${id}`;

function terms(fd) {
  const plan = text(fd, "plan", 20);
  const starts = text(fd, "starts_on", 10);
  const ends = text(fd, "ends_on", 10);
  const n = Object.fromEntries(["seats", "monthly_rate", "lock_in_months", "notice_days", "escalation_pct", "monthly_credits_hours", "deposit_amount"].map((k) => [k, num(fd, k)]));
  if (!PLANS.some(([p]) => p === plan)) return "Pick a plan.";
  if (!isDate(starts) || (ends && !isDate(ends)) || (ends && ends < starts)) return "Check the start and end dates.";
  if (Object.values(n).some(Number.isNaN) || n.monthly_rate === null) return "Rates, seats and terms must be positive numbers; the monthly rate is required.";
  return {
    plan, starts_on: starts, ends_on: ends || null, seats: n.seats ?? 1, monthly_rate: n.monthly_rate, lock_in_months: n.lock_in_months ?? 0,
    notice_days: n.notice_days ?? 30, escalation_pct: n.escalation_pct ?? 0, monthly_credits_hours: n.monthly_credits_hours ?? 0,
    deposit_amount: n.deposit_amount ?? 0, notes: optText(fd, "notes", 2000),
  };
}

export async function createContract(fd) {
  const { supabase } = await requirePermission("contracts.manage");
  const company = text(fd, "company_id", 36);
  const row = terms(fd);
  if (typeof row === "string") back(`/admin/contracts/new?company=${company}`, row);
  if (!isId(company)) back("/admin/contracts/new", "Pick a client.");
  const { data: c } = await supabase.from("companies").select("centre_id").eq("id", company).maybeSingle();
  const centre = text(fd, "centre_id", 36);
  const quote = text(fd, "quote_id", 36);
  const { data, error } = await supabase.from("contracts").insert({
    ...row, company_id: company, centre_id: isId(centre) ? centre : c?.centre_id, quote_id: isId(quote) ? quote : null,
  }).select("id").single();
  if (error) back(`/admin/contracts/new?company=${company}`, friendly(error));
  redirect(path(data.id));
}

export async function updateContract(fd) {
  const { supabase } = await requirePermission("contracts.manage");
  const id = text(fd, "id", 36);
  const row = terms(fd);
  if (typeof row === "string") back(path(id), row);
  const { error } = await supabase.from("contracts").update(row).eq("id", id).eq("status", "draft");
  back(path(id), friendly(error), error ? undefined : "Saved.");
}

export async function activateContract(fd) {
  const { supabase } = await requirePermission("contracts.manage");
  const id = text(fd, "id", 36);
  const { data: k, error } = await supabase.from("contracts").update({ status: "active" }).eq("id", id).eq("status", "draft").select("company_id").maybeSingle();
  if (k) await supabase.from("companies").update({ status: "active" }).eq("id", k.company_id).eq("status", "onboarding");
  revalidatePath(path(id));
  back(path(id), friendly(error), error ? undefined : "Contract is active and will be included in the monthly billing run.");
}

export async function allocateToContract(fd) {
  const { supabase } = await requirePermission("inventory.allocation.manage");
  const id = text(fd, "id", 36);
  const unit = text(fd, "unit_id", 36);
  const seats = num(fd, "seats");
  const { data: k } = await supabase.from("contracts").select("*, companies(legal_name)").eq("id", id).maybeSingle();
  if (!k || !isId(unit) || !seats || Number.isNaN(seats)) back(path(id), "Pick a unit and the seats.");
  const { error } = await supabase.from("inventory_allocations").insert({
    inventory_unit_id: unit, contract_id: id, company_id: k.company_id, client_name: k.companies.legal_name,
    seats, starts_on: k.starts_on, ends_on: k.ends_on,
  });
  revalidatePath(path(id));
  back(path(id), friendly(error));
}

export async function recordDeposit(fd) {
  const { supabase } = await requirePermission("contracts.manage");
  const id = text(fd, "id", 36);
  const on = text(fd, "deposit_received_on", 10);
  if (!isDate(on)) back(path(id), "Enter the date the deposit was received.");
  const { error } = await supabase.from("contracts").update({ deposit_received_on: on }).eq("id", id);
  back(path(id), friendly(error), error ? undefined : "Deposit recorded as a liability (refundable).");
}

/** Notice: end date = notice date + notice period, but never inside the lock-in. */
export async function giveNotice(fd) {
  const { supabase } = await requirePermission("contracts.manage");
  const id = text(fd, "id", 36);
  const on = text(fd, "notice_given_on", 10) || todayISTDate();
  const { data: k } = await supabase.from("contracts").select("*").eq("id", id).maybeSingle();
  if (!k || k.status !== "active" || !isDate(on)) back(path(id), "Only active contracts can be put on notice.");
  const lockEnd = new Date(`${k.starts_on}T00:00:00Z`);
  lockEnd.setUTCMonth(lockEnd.getUTCMonth() + k.lock_in_months);
  const byNotice = addDays(on, k.notice_days);
  const lock = addDays(lockEnd.toISOString().slice(0, 10), -1);
  const ends = byNotice > lock ? byNotice : lock;
  const { error } = await supabase.from("contracts").update({ status: "notice", notice_given_on: on, ends_on: ends, exit_reason: optText(fd, "exit_reason", 300) }).eq("id", id);
  if (!error) await supabase.from("inventory_allocations").update({ ends_on: ends }).eq("contract_id", id).eq("status", "active");
  revalidatePath(path(id));
  back(path(id), friendly(error), error ? undefined : `Contract ends on ${ends}${ends === lock && byNotice < lock ? " (lock-in)" : ""}.`);
}

/** Exit: units back to available, deposit refund recorded for the closing statement. */
export async function endContract(fd) {
  const { supabase } = await requirePermission("contracts.manage");
  const id = text(fd, "id", 36);
  const deductions = num(fd, "deposit_deductions") ?? 0;
  if (Number.isNaN(deductions)) back(path(id), "Deductions must be a positive number.");
  const { data: k } = await supabase.from("contracts").select("*").eq("id", id).maybeSingle();
  if (!k || !["active", "notice"].includes(k.status)) back(path(id), "Only running contracts can be ended.");
  const ends = k.ends_on && k.ends_on <= todayISTDate() ? k.ends_on : todayISTDate();
  const refund = k.deposit_received_on ? Math.max(0, Number(k.deposit_amount) - deductions) : 0;
  const { error } = await supabase.from("contracts").update({
    status: "ended", ends_on: ends, deposit_deductions: deductions, deposit_refunded_amount: refund, deposit_refunded_on: refund ? todayISTDate() : null,
  }).eq("id", id);
  if (!error) {
    await supabase.from("inventory_allocations").update({ status: "ended", ends_on: ends, release_reason: "Contract ended" }).eq("contract_id", id).eq("status", "active").lte("starts_on", ends);
    await supabase.from("inventory_allocations").update({ status: "cancelled", release_reason: "Contract ended" }).eq("contract_id", id).eq("status", "active").gt("starts_on", ends);
    const { count } = await supabase.from("contracts").select("id", { count: "exact", head: true }).eq("company_id", k.company_id).in("status", ["active", "notice"]);
    if (!count) await supabase.from("companies").update({ status: "exited" }).eq("id", k.company_id);
  }
  revalidatePath(path(id));
  back(path(id), friendly(error), error ? undefined : "Contract ended. Raise the final invoice from Invoices if anything is due.");
}

/** Renewal: a new draft contract starting the day after this one ends, at the escalated rate. */
export async function renewContract(fd) {
  const { supabase } = await requirePermission("contracts.manage");
  const id = text(fd, "id", 36);
  const { data: k } = await supabase.from("contracts").select("*").eq("id", id).maybeSingle();
  if (!k?.ends_on) back(path(id), "Set an end date before renewing.");
  const starts = addDays(k.ends_on, 1);
  const { id: _id, created_at, updated_at, status, notice_given_on, exit_reason, deposit_refunded_amount, deposit_deductions, deposit_refunded_on, created_by, ...rest } = k;
  const { data, error } = await supabase.from("contracts").insert({
    ...rest, starts_on: starts, ends_on: null, monthly_rate: escalatedRate(Number(k.monthly_rate), k.starts_on, starts, Number(k.escalation_pct)),
    notes: `Renewal of contract from ${k.starts_on}`,
  }).select("id").single();
  if (error) back(path(id), friendly(error));
  redirect(path(data.id));
}

/** Proforma for a new client: first month (prorated) + security deposit (no GST). */
export async function createProforma(fd) {
  const { supabase } = await requirePermission("billing.manage");
  const id = text(fd, "id", 36);
  const { data: k } = await supabase.from("contracts").select("*").eq("id", id).maybeSingle();
  if (!k) back("/admin/contracts", "Unknown contract.");
  const { sac } = await getSettings(supabase, "billing");
  const month = k.starts_on.slice(0, 7);
  const lines = contractLines(k, month, sac);
  const setup = num(fd, "setup_fee");
  if (setup) lines.push({ description: "One-time setup fee", quantity: 1, rate: setup, amount: setup });
  if (Number(k.deposit_amount) > 0) lines.push({ description: "Refundable security deposit", quantity: 1, rate: Number(k.deposit_amount), amount: Number(k.deposit_amount), taxable: false });
  const p = monthPeriod(month);
  const res = await createDraftInvoice(supabase, {
    companyId: k.company_id, centreId: k.centre_id, kind: "proforma", contractId: id, issueDate: todayISTDate(),
    periodStart: k.starts_on > p.start ? k.starts_on : p.start, periodEnd: p.end, lines, notes: `Proforma for ${planLabel(k.plan)} from ${k.starts_on}`,
  });
  if (res.error) back(path(id), friendly(res.error));
  redirect(`/admin/billing/${res.id}`);
}
