"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { back, friendly, isDate, isId, num, optText, text } from "@/lib/admin/form";
import { createDraftInvoice, recalcDraft } from "@/lib/admin/invoices";
import { getSettings } from "@/lib/admin/settings";
import { scopedCentres } from "@/lib/admin/scope";
import { todayISTDate } from "@/lib/admin/time";
import { balanceOf, contractLines, inr, monthPeriod, r2 } from "@/lib/billing";
import { sendEmail } from "@/lib/notify";
import { createPaymentLink, razorpayReady } from "@/lib/razorpay";
import { BASE_URL } from "@/lib/seo/metadata";

const path = (id) => `/admin/billing/${id}`;

/** Monthly run: one draft per active contract (prorated), plus last month's paid room bookings as add-ons. */
export async function runBilling(fd) {
  const { supabase } = await requirePermission("billing.manage");
  const month = text(fd, "month", 7);
  if (!/^\d{4}-\d{2}$/.test(month)) back("/admin/billing/run", "Pick a month.");
  const { ids } = await scopedCentres(supabase);
  const p = monthPeriod(month);
  const prev = monthPeriod(new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 2, 1)).toISOString().slice(0, 7));
  const { sac } = await getSettings(supabase, "billing");
  const { data: contracts } = await supabase.from("contracts").select("*").in("status", ["active", "notice"])
    .in("centre_id", ids).lte("starts_on", p.end).or(`ends_on.is.null,ends_on.gte.${p.start}`);
  const { data: bookings } = await supabase.from("bookings").select("id, company_id, amount, starts_at")
    .is("invoice_id", null).gt("amount", 0).neq("status", "cancelled").not("company_id", "is", null)
    .gte("starts_at", `${prev.start}T00:00:00+05:30`).lte("starts_at", `${prev.end}T23:59:59+05:30`);
  let created = 0, skipped = 0, failed = 0;
  for (const k of contracts || []) {
    const lines = contractLines(k, month, sac);
    const extras = (bookings || []).filter((b) => b.company_id === k.company_id);
    const extraTotal = r2(extras.reduce((s, b) => s + Number(b.amount), 0));
    if (extraTotal) lines.push({ description: `Meeting room bookings · ${prev.start.slice(0, 7)}`, quantity: 1, rate: extraTotal, amount: extraTotal });
    if (!lines.length) continue;
    const res = await createDraftInvoice(supabase, {
      companyId: k.company_id, centreId: k.centre_id, kind: "tax", contractId: k.id, issueDate: p.start < todayISTDate() ? todayISTDate() : p.start,
      periodStart: k.starts_on > p.start ? k.starts_on : p.start, periodEnd: k.ends_on && k.ends_on < p.end ? k.ends_on : p.end, lines,
    });
    if (res.error?.code === "23505") skipped++;
    else if (res.error) failed++;
    else {
      created++;
      if (extras.length) {
        await supabase.from("bookings").update({ invoice_id: res.id }).in("id", extras.map((b) => b.id));
        bookings.splice(0, bookings.length, ...bookings.filter((b) => !extras.includes(b)));
      }
    }
  }
  revalidatePath("/admin/billing");
  back("/admin/billing?tab=review", null, `Billing run for ${month}: ${created} drafts created, ${skipped} already invoiced${failed ? `, ${failed} failed` : ""}.`);
}

export async function createManualInvoice(fd) {
  const { supabase } = await requirePermission("billing.manage");
  const company = text(fd, "company_id", 36);
  const kind = text(fd, "kind", 10) === "proforma" ? "proforma" : "tax";
  const description = text(fd, "description", 200);
  const amount = num(fd, "amount");
  const { data: c } = isId(company) ? await supabase.from("companies").select("centre_id").eq("id", company).maybeSingle() : { data: null };
  if (!c?.centre_id) back("/admin/billing/new", "Pick a client that has a home centre.");
  if (!description || !amount || Number.isNaN(amount)) back(`/admin/billing/new?company=${company}`, "Enter a description and amount.");
  const res = await createDraftInvoice(supabase, {
    companyId: company, centreId: c.centre_id, kind, issueDate: todayISTDate(),
    lines: [{ description, quantity: 1, rate: amount, amount, taxable: fd.get("taxable") !== "off" }], notes: optText(fd, "notes", 500),
  });
  if (res.error) back(`/admin/billing/new?company=${company}`, friendly(res.error));
  redirect(path(res.id));
}

export async function addLine(fd) {
  const { supabase } = await requirePermission("billing.manage");
  const id = text(fd, "invoice_id", 36);
  const qty = num(fd, "quantity") || 1;
  const rate = num(fd, "rate");
  const description = text(fd, "description", 200);
  if (!description || rate === null || Number.isNaN(rate) || Number.isNaN(qty)) back(path(id), "Enter a description, quantity and rate.");
  const { sac } = await getSettings(supabase, "billing");
  const taxable = fd.get("taxable") === "on";
  const { error } = await supabase.from("invoice_lines").insert({ invoice_id: id, description, quantity: qty, rate, amount: r2(qty * rate), taxable, sac: taxable ? sac : null, position: 99 });
  if (!error) await recalcDraft(supabase, id);
  revalidatePath(path(id));
  back(path(id), friendly(error));
}

export async function removeLine(fd) {
  const { supabase } = await requirePermission("billing.manage");
  const id = text(fd, "invoice_id", 36);
  const { error } = await supabase.from("invoice_lines").delete().eq("id", text(fd, "line_id", 36)).eq("invoice_id", id);
  if (!error) await recalcDraft(supabase, id);
  back(path(id), friendly(error));
}

export async function setDraftState(fd) {
  const { supabase } = await requirePermission("billing.manage");
  const id = text(fd, "id", 36);
  const to = text(fd, "to", 10);
  if (to === "delete") {
    const { error } = await supabase.from("invoices").delete().eq("id", id).eq("status", "draft");
    if (error) back(path(id), friendly(error));
    back("/admin/billing?tab=review", null, "Draft deleted.");
  }
  const { error } = await supabase.from("invoices").update({ status: to === "hold" ? "on_hold" : "draft" }).eq("id", id).in("status", ["draft", "on_hold"]);
  back(path(id), friendly(error));
}

export async function issueInvoice(fd) {
  const { supabase } = await requirePermission("billing.approve");
  const id = text(fd, "id", 36);
  const { data, error } = await supabase.rpc("issue_invoice", { target: id });
  revalidatePath(path(id));
  back(path(id), friendly(error), error ? undefined : `Issued as ${data}.`);
}

/** Review queue: issue every draft in scope (drafts on hold are left alone). */
export async function issueAllDrafts() {
  const { supabase } = await requirePermission("billing.approve");
  const { ids } = await scopedCentres(supabase);
  const { data: drafts } = await supabase.from("invoices").select("id").eq("status", "draft").in("centre_id", ids).order("created_at");
  let ok = 0;
  const problems = [];
  for (const d of drafts || []) {
    const { error } = await supabase.rpc("issue_invoice", { target: d.id });
    if (error) problems.push(error.message);
    else ok++;
  }
  revalidatePath("/admin/billing");
  back("/admin/billing?tab=review", problems.length ? `${ok} issued; ${problems.length} could not be issued: ${[...new Set(problems)].join("; ")}` : null, `${ok} invoices issued.`);
}

export async function cancelInvoice(fd) {
  const { supabase } = await requirePermission("billing.approve");
  const id = text(fd, "id", 36);
  const { data: inv } = await supabase.from("invoices").select("amount_paid, status").eq("id", id).maybeSingle();
  if (Number(inv?.amount_paid) > 0) back(path(id), "This invoice has payments. Raise a credit note instead.");
  const { error } = await supabase.from("invoices").update({ status: "cancelled" }).eq("id", id).eq("status", "issued");
  back(path(id), friendly(error), error ? undefined : "Invoice cancelled. Its number stays used.");
}

export async function recordPayment(fd) {
  const { supabase } = await requirePermission("payments.manage");
  const id = text(fd, "invoice_id", 36);
  const amount = num(fd, "amount") ?? 0;
  const tds = num(fd, "tds_amount") ?? 0;
  const paidOn = text(fd, "paid_on", 10);
  const method = text(fd, "method", 10);
  if (Number.isNaN(amount) || Number.isNaN(tds) || amount + tds <= 0) back(path(id), "Enter the amount received and/or TDS deducted.");
  if (!isDate(paidOn) || !["bank", "upi", "cash", "cheque", "card"].includes(method)) back(path(id), "Pick a date and method.");
  const { error } = await supabase.from("payments").insert({ invoice_id: id, amount, tds_amount: tds, paid_on: paidOn, method, reference: optText(fd, "reference", 100) });
  revalidatePath(path(id));
  back(path(id), friendly(error), error ? undefined : "Payment recorded.");
}

export async function issueCreditNote(fd) {
  const { supabase } = await requirePermission("billing.approve");
  const id = text(fd, "invoice_id", 36);
  const taxable = num(fd, "taxable");
  const reason = text(fd, "reason", 300);
  if (!taxable || Number.isNaN(taxable) || !reason) back(path(id), "Enter the taxable amount and a reason.");
  const [{ data: inv }, settings] = await Promise.all([supabase.from("invoices").select("subtotal, cgst, sgst, igst").eq("id", id).maybeSingle(), getSettings(supabase, "billing")]);
  const tax = r2((taxable * Number(settings.gst_rate)) / 100);
  const { data, error } = await supabase.rpc("issue_credit_note", { target: id, taxable_amount: taxable, tax_amount: inv ? tax : 0, why: reason });
  revalidatePath(path(id));
  back(path(id), friendly(error), error ? undefined : `Credit note ${data} issued.`);
}

/** Paid proforma -> issued tax invoice for its taxable lines, settled by adjustment; deposit marked received. */
export async function convertProforma(fd) {
  const { supabase } = await requirePermission("billing.approve");
  const id = text(fd, "id", 36);
  const { data: pf } = await supabase.from("invoices").select("*, invoice_lines(*)").eq("id", id).maybeSingle();
  if (!pf || pf.kind !== "proforma" || pf.status !== "paid" || pf.converted_to) back(path(id), "Only a fully paid proforma can be converted, once.");
  const lines = pf.invoice_lines.filter((l) => l.taxable).map((l) => ({ description: l.description, quantity: Number(l.quantity), rate: Number(l.rate), amount: Number(l.amount) }));
  const res = await createDraftInvoice(supabase, {
    companyId: pf.company_id, centreId: pf.centre_id, kind: "tax", contractId: pf.contract_id, issueDate: todayISTDate(),
    periodStart: pf.period_start, periodEnd: pf.period_end, lines, notes: `Against proforma ${pf.number}`,
  });
  if (res.error) back(path(id), friendly(res.error));
  const { error } = await supabase.rpc("issue_invoice", { target: res.id });
  if (error) back(path(res.id), friendly(error));
  const { data: tax } = await supabase.from("invoices").select("total").eq("id", res.id).single();
  await supabase.from("payments").insert({ invoice_id: res.id, amount: tax.total, method: "adjustment", reference: `Proforma ${pf.number}` });
  await supabase.from("invoices").update({ converted_to: res.id }).eq("id", id);
  if (pf.contract_id && pf.invoice_lines.some((l) => !l.taxable)) {
    const { data: lastPay } = await supabase.from("payments").select("paid_on").eq("invoice_id", id).order("paid_on", { ascending: false }).limit(1).maybeSingle();
    await supabase.from("contracts").update({ deposit_received_on: lastPay?.paid_on || todayISTDate() }).eq("id", pf.contract_id).is("deposit_received_on", null);
  }
  redirect(path(res.id));
}

export async function emailInvoice(fd) {
  const { supabase } = await requirePermission("billing.read");
  const id = text(fd, "id", 36);
  const { data: inv } = await supabase.from("invoices").select("*, companies(legal_name, billing_email)").eq("id", id).maybeSingle();
  if (!inv?.number) back(path(id), "Issue the invoice before sending it.");
  if (!inv.companies?.billing_email) back(path(id), "Add a billing email on the client first.");
  const res = await sendEmail(
    inv.companies.billing_email,
    `NeoHub ${inv.kind === "proforma" ? "proforma" : "invoice"} ${inv.number} · ${inr(inv.total)}`,
    `Dear ${inv.companies.legal_name},\n\nYour ${inv.kind === "proforma" ? "proforma invoice" : "invoice"} ${inv.number} for ${inr(inv.total)} is due on ${inv.due_date}.\n\n` +
      `View and download it on your client portal: ${BASE_URL}/portal/invoices/${inv.id}\n${inv.payment_link ? `Pay online: ${inv.payment_link}\n` : ""}\nThank you,\nNeoHub`,
  );
  if (res.skipped) back(path(id), "Email isn't set up yet (RESEND_API_KEY and EMAIL_FROM).");
  if (res.error) back(path(id), res.error);
  await supabase.from("invoices").update({ sent_at: new Date().toISOString() }).eq("id", id);
  back(path(id), null, `Sent to ${inv.companies.billing_email}.`);
}

export async function makePaymentLink(fd) {
  const { supabase } = await requirePermission("billing.manage");
  const id = text(fd, "id", 36);
  if (!razorpayReady()) back(path(id), "Razorpay isn't set up yet (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET).");
  const { data: inv } = await supabase.from("invoices").select("*, companies(legal_name, billing_email, phone)").eq("id", id).maybeSingle();
  if (!inv?.number) back(path(id), "Issue the invoice first.");
  const res = await createPaymentLink({
    invoiceId: id, number: inv.number, amount: balanceOf(inv), name: inv.companies.legal_name, email: inv.companies.billing_email,
    phone: inv.companies.phone, callbackUrl: `${BASE_URL}/portal/invoices/${id}`,
  });
  if (res.error) back(path(id), res.error);
  await supabase.from("invoices").update({ payment_link: res.url }).eq("id", id);
  back(path(id), null, "Payment link created.");
}
