import type { SupabaseClient } from "@supabase/supabase-js";
import { addBusinessMinutes } from "@/lib/sla";
import { notifyUsers, sendEmail, staffForCentre } from "@/lib/notify";
import { createServiceClient } from "@/lib/supabase/service";
import { BASE_URL } from "@/lib/seo/metadata";

export const PRIORITIES: [string, string][] = [["low", "Low"], ["medium", "Medium"], ["high", "High"], ["urgent", "Urgent"]];
export const TICKET_STATUSES: [string, string][] = [["open", "Open"], ["in_progress", "In progress"], ["waiting_on_client", "Waiting on client"], ["resolved", "Resolved"], ["closed", "Closed"]];
export const LEVEL_ROLE: Record<number, string> = { 2: "centre_manager", 3: "city_manager", 4: "owner" };

type NewTicket = {
  centre_id: string; company_id?: string | null; category_id?: string | null; priority?: string; subject: string; body: string;
  source: string; requester_name?: string | null; requester_email?: string | null; author_kind: "staff" | "client" | "system";
};

/** SLA due times from the category/priority policy and the centre's opening hours. */
export async function slaDue(db: SupabaseClient, centreId: string, categoryId: string | null, priority: string, from: Date) {
  const [{ data: policies }, { data: centre }] = await Promise.all([
    db.from("sla_policies").select("category_id, first_response_mins, resolution_mins").eq("priority", priority),
    db.from("centres").select("is_24h, opens_at, closes_at").eq("id", centreId).maybeSingle(),
  ]);
  const policy = (policies || []).find((p) => p.category_id === categoryId) || (policies || []).find((p) => !p.category_id);
  if (!policy) return { first_response_due: null, resolution_due: null, first_response_mins: null };
  const hours = { is24h: Boolean(centre?.is_24h), opensAt: centre?.opens_at, closesAt: centre?.closes_at };
  return {
    first_response_due: addBusinessMinutes(from, policy.first_response_mins, hours).toISOString(),
    resolution_due: addBusinessMinutes(from, policy.resolution_mins, hours).toISOString(),
    first_response_mins: policy.first_response_mins as number,
  };
}

/**
 * Creates a ticket with SLA timers, routes it to the category's role at the centre, alerts them and
 * acknowledges the requester by email. `db` is the caller's client (RLS applies); routing uses the service client.
 */
export async function createTicket(db: SupabaseClient, t: NewTicket) {
  const priority = t.priority || "medium";
  const service = createServiceClient();
  // Service client: portal users can't read centre hours.
  const due = await slaDue(service, t.centre_id, t.category_id || null, priority, new Date());
  const { data: category } = t.category_id ? await service.from("ticket_categories").select("routes_to").eq("id", t.category_id).maybeSingle() : { data: null };
  const staff = await staffForCentre(service, t.centre_id, [category?.routes_to || "centre_manager"]);
  const { data: admins } = await service.from("admin_users").select("user_id, role").in("user_id", staff.length ? staff : ["00000000-0000-0000-0000-000000000000"]);
  const assignee = (admins || []).find((a) => a.role === (category?.routes_to || "centre_manager"))?.user_id || null;

  const { data: ticket, error } = await db.from("tickets").insert({
    centre_id: t.centre_id, company_id: t.company_id || null, category_id: t.category_id || null, priority, subject: t.subject,
    source: t.source, requester_name: t.requester_name || null, requester_email: t.requester_email || null,
    first_response_due: due.first_response_due, resolution_due: due.resolution_due,
    ...(t.author_kind === "staff" ? { assigned_to: assignee } : {}),
  }).select("id, number").single();
  if (error) return { error };
  // Clients can't set assignee or post system events; the service client does both after the insert.
  if (t.author_kind !== "staff" && assignee) await service.from("tickets").update({ assigned_to: assignee }).eq("id", ticket.id);
  await (t.author_kind === "system" ? service : db).from("ticket_events").insert({ ticket_id: ticket.id, body: t.body || t.subject, author_kind: t.author_kind, kind: "comment" });
  await notifyUsers(service, assignee ? [assignee] : staff, `New ticket #${ticket.number}: ${t.subject}`, undefined, `/admin/tickets/${ticket.id}`);

  if (t.requester_email) {
    const { data: settings } = await service.from("app_settings").select("value").eq("key", "helpdesk").maybeSingle();
    const template: string = settings?.value?.ack_template || "We have received your request {ticket}.";
    const mins = due.first_response_mins;
    const within = mins ? (mins >= 60 ? `${Math.round(mins / 60)} working hour(s)` : `${mins} minutes`) : "one working day";
    await sendEmail(t.requester_email, `[NH-${ticket.number}] ${t.subject}`,
      `${template.replace("{ticket}", `#NH-${ticket.number}`).replace("{first_response}", within)}\n\nTrack it on your portal: ${BASE_URL}/portal/tickets/${ticket.id}\n\nReply to this email to add to the ticket.`,
      process.env.SUPPORT_INBOUND_EMAIL || undefined);
  }
  return { id: ticket.id as string, number: ticket.number as number };
}

/** Hourly/daily sweep: warn before breach, escalate one level after. Service client. */
export async function runSlaEscalation(service: SupabaseClient, warnPct = 80) {
  const now = new Date();
  const { data: open } = await service.from("tickets").select("*").in("status", ["open", "in_progress"]).is("paused_at", null);
  let warned = 0, escalated = 0;
  for (const t of open || []) {
    const responseLate = !t.first_responded_at && t.first_response_due && new Date(t.first_response_due) < now;
    const resolutionLate = t.resolution_due && new Date(t.resolution_due) < now;
    if ((responseLate || resolutionLate) && t.escalation_level < 4) {
      const level = t.escalation_level + 1;
      await service.from("tickets").update({ escalation_level: level }).eq("id", t.id);
      await service.from("ticket_events").insert({ ticket_id: t.id, kind: "escalate", internal: true, author_kind: "system", author_id: null,
        body: `SLA ${responseLate ? "first response" : "resolution"} missed. Escalated to level ${level}.` });
      const who = await staffForCentre(service, t.centre_id, [LEVEL_ROLE[level]]);
      await notifyUsers(service, who, `Escalated: ticket #${t.number} missed its SLA`, t.subject, `/admin/tickets/${t.id}`);
      escalated++;
    } else if (t.resolution_due && !t.breach_warned_at) {
      const start = new Date(t.created_at).getTime();
      const end = new Date(t.resolution_due).getTime();
      if ((now.getTime() - start) / Math.max(1, end - start) >= warnPct / 100) {
        await service.from("tickets").update({ breach_warned_at: now.toISOString() }).eq("id", t.id);
        await notifyUsers(service, [t.assigned_to], `Ticket #${t.number} is close to its SLA`, t.subject, `/admin/tickets/${t.id}`);
        warned++;
      }
    }
  }
  return `${escalated} escalated, ${warned} warned`;
}
