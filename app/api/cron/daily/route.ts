import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { addDays, balanceOf, inr } from "@/lib/billing";
import { runSlaEscalation } from "@/lib/helpdesk";
import { notifyUsers, sendEmail, staffForCentre } from "@/lib/notify";
import { BASE_URL } from "@/lib/seo/metadata";
import { createServiceClient } from "@/lib/supabase/service";
import { todayISTDate } from "@/lib/admin/time";

type Service = ReturnType<typeof createServiceClient>;
type Params = Record<string, unknown>;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000);

const RULES: Record<string, (s: Service, p: Params, today: string) => Promise<string>> = {
  async invoice_reminders(s, p, today) {
    const offsets = (p.days as number[]) || [-3, 0, 3, 7, 15];
    const { data } = await s.from("invoices").select("id, number, due_date, total, amount_paid, tds_amount, credited_amount, payment_link, companies(legal_name, billing_email)")
      .eq("kind", "tax").in("status", ["issued", "partially_paid"]);
    let sent = 0;
    for (const i of data || []) {
      const c = i.companies as unknown as { legal_name: string; billing_email: string | null } | null;
      if (!c?.billing_email || !offsets.includes(daysBetween(today, i.due_date))) continue;
      const late = daysBetween(today, i.due_date);
      await sendEmail(c.billing_email, `${late > 0 ? "Overdue" : "Reminder"}: NeoHub invoice ${i.number}`,
        `Dear ${c.legal_name},\n\nInvoice ${i.number} has ${inr(balanceOf(i))} outstanding, ${late > 0 ? `${late} day(s) past` : late === 0 ? "due today" : `due on ${i.due_date}`}.\n${i.payment_link ? `Pay online: ${i.payment_link}\n` : ""}View it on your portal: ${BASE_URL}/portal/invoices/${i.id}\n\nIgnore this if you have already paid.\n— NeoHub accounts`);
      sent++;
    }
    return `${sent} reminders`;
  },
  async overdue_task(s, p, today) {
    const cutoff = addDays(today, -Number(p.days ?? 7));
    const { data } = await s.from("invoices").select("id, number, centre_id").eq("kind", "tax").in("status", ["issued", "partially_paid"]).eq("due_date", cutoff);
    for (const i of data || []) await notifyUsers(s, await staffForCentre(s, i.centre_id, ["city_manager", "finance"]), `Invoice ${i.number} is ${p.days ?? 7} days overdue`, undefined, `/admin/billing/${i.id}`);
    return `${(data || []).length} alerts`;
  },
  async renewal_alerts(s, p, today) {
    const days = (p.days as number[]) || [60, 30, 7];
    const { data } = await s.from("contracts").select("id, centre_id, ends_on, companies(legal_name)").in("status", ["active", "notice"]).in("ends_on", days.map((d) => addDays(today, d)));
    for (const c of data || []) {
      const name = (c.companies as unknown as { legal_name: string } | null)?.legal_name;
      await notifyUsers(s, await staffForCentre(s, c.centre_id, ["sales", "centre_manager"]), `${name}'s contract ends on ${c.ends_on}`, "Renew or plan the exit.", `/admin/contracts/${c.id}`);
    }
    return `${(data || []).length} alerts`;
  },
  sla_escalation: (s, p) => runSlaEscalation(s, Number(p.warn_pct ?? 80)),
  async lead_reassign(s, p) {
    const before = new Date(Date.now() - Number(p.hours ?? 24) * 3600000).toISOString();
    const { data } = await s.from("leads").select("id, name, centre_id, assigned_to").eq("status", "new").lt("created_at", before).gt("created_at", new Date(Date.now() - 7 * 86400000).toISOString());
    for (const l of data || []) await notifyUsers(s, l.assigned_to ? [l.assigned_to] : await staffForCentre(s, l.centre_id, ["sales", "centre_manager"]), `Lead ${l.name} has not been contacted`, undefined, `/admin/leads/${l.id}`);
    return `${(data || []).length} stale leads`;
  },
  async document_expiry(s, p, today) {
    const { data } = await s.from("company_documents").select("file_name, kind, expires_on, companies(id, legal_name, billing_email, centre_id)").eq("expires_on", addDays(today, Number(p.days ?? 30)));
    for (const d of data || []) {
      const c = d.companies as unknown as { id: string; legal_name: string; billing_email: string | null; centre_id: string | null } | null;
      if (c?.billing_email) await sendEmail(c.billing_email, `Please send an updated ${d.kind.replace(/_/g, " ")}`, `Dear ${c.legal_name},\n\nYour ${d.kind.replace(/_/g, " ")} (${d.file_name}) on file with NeoHub expires on ${d.expires_on}. Please upload a fresh copy on your portal: ${BASE_URL}/portal/documents\n\n— NeoHub`);
      if (c) await notifyUsers(s, await staffForCentre(s, c.centre_id, ["centre_manager"]), `${c.legal_name}: ${d.kind.replace(/_/g, " ")} expires ${d.expires_on}`, undefined, `/admin/companies/${c.id}?tab=documents`);
    }
    return `${(data || []).length} expiring`;
  },
  async missed_checklists(s, _p, today) {
    // Runs once a day, so this flags yesterday's dailies that never finished.
    const day = addDays(today, -1);
    const [{ data: lists }, { data: runs }] = await Promise.all([
      s.from("checklists").select("id, name, centre_id, frequency").eq("is_active", true).eq("frequency", "daily"),
      s.from("checklist_runs").select("checklist_id").eq("day", day).not("completed_at", "is", null),
    ]);
    const done = new Set((runs || []).map((r) => r.checklist_id));
    const missed = (lists || []).filter((l) => !done.has(l.id));
    for (const l of missed) await notifyUsers(s, await staffForCentre(s, l.centre_id, ["centre_manager"]), `Checklist missed: ${l.name} (${day})`, undefined, "/admin/checklists");
    return `${missed.length} missed`;
  },
  // shortcut: late fees are added by hand on the next draft; automate once the fee policy is final.
  late_fee: async () => "manual for now",
};

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization") || "";
  if (!secret || auth.length !== secret.length + 7 || !crypto.timingSafeEqual(Buffer.from(auth), Buffer.from(`Bearer ${secret}`))) {
    return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  }
  const s = createServiceClient();
  const today = todayISTDate();
  const { data: rules } = await s.from("automation_rules").select("key, enabled, params");
  const results: Record<string, string> = {};
  for (const r of rules || []) {
    if (!r.enabled || !RULES[r.key]) continue;
    try { results[r.key] = await RULES[r.key](s, r.params || {}, today); } catch (e) { results[r.key] = `failed: ${(e as Error).message}`; }
    await s.from("automation_rules").update({ last_run_at: new Date().toISOString(), last_result: results[r.key] }).eq("key", r.key);
  }
  return NextResponse.json({ ok: true, results });
}
