"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { back, friendly, isEmail, isId, optText, text } from "@/lib/admin/form";
import { createTicket, PRIORITIES, slaDue, TICKET_STATUSES } from "@/lib/helpdesk";
import { sendEmail } from "@/lib/notify";
import { BASE_URL } from "@/lib/seo/metadata";

const path = (id) => `/admin/tickets/${id}`;

export async function createStaffTicket(fd) {
  const { supabase } = await requirePermission("tickets.manage");
  const centre = text(fd, "centre_id", 36);
  const subject = text(fd, "subject", 200);
  const priority = text(fd, "priority", 10);
  const email = optText(fd, "requester_email", 160);
  if (!isId(centre) || !subject || !PRIORITIES.some(([p]) => p === priority)) back("/admin/tickets/new", "Centre, subject and priority are required.");
  if (email && !isEmail(email)) back("/admin/tickets/new", "Requester email is not valid.");
  const company = text(fd, "company_id", 36);
  const category = text(fd, "category_id", 36);
  const source = ["front_desk", "phone", "whatsapp", "email"].includes(text(fd, "source", 20)) ? text(fd, "source", 20) : "front_desk";
  const res = await createTicket(supabase, {
    centre_id: centre, company_id: isId(company) ? company : null, category_id: isId(category) ? category : null, priority, subject,
    body: text(fd, "body", 4000), source, requester_name: optText(fd, "requester_name", 120), requester_email: email, author_kind: "staff",
  });
  if (res.error) back("/admin/tickets/new", friendly(res.error));
  redirect(path(res.id));
}

/** Reply or internal note. The first public reply stops the first-response clock. */
export async function replyTicket(fd) {
  const { supabase } = await requirePermission("tickets.manage");
  const id = text(fd, "id", 36);
  const internal = fd.get("internal") === "on";
  let body = text(fd, "body", 4000);
  const canned = text(fd, "canned_id", 36);
  if (!body && isId(canned)) body = (await supabase.from("canned_replies").select("body").eq("id", canned).maybeSingle()).data?.body || "";
  if (!body) back(path(id), "Write a reply or pick a canned reply.");
  const { data: t } = await supabase.from("tickets").select("*, companies(billing_email)").eq("id", id).maybeSingle();
  if (!t) back("/admin/tickets", "Unknown ticket.");
  const { error } = await supabase.from("ticket_events").insert({ ticket_id: id, body, internal, author_kind: "staff" });
  if (error) back(path(id), friendly(error));
  if (!internal) {
    const patch = { ...(t.first_responded_at ? {} : { first_responded_at: new Date().toISOString() }), ...(t.status === "open" ? { status: "in_progress" } : {}) };
    if (Object.keys(patch).length) await supabase.from("tickets").update(patch).eq("id", id);
    const to = t.requester_email || t.companies?.billing_email;
    if (to) await sendEmail(to, `Re: [NH-${t.number}] ${t.subject}`, `${body}\n\n— NeoHub support\nView the ticket: ${BASE_URL}/portal/tickets/${id}`, process.env.SUPPORT_INBOUND_EMAIL || undefined);
  }
  revalidatePath(path(id));
  back(path(id));
}

/** Status, priority, category and assignee. Waiting on client pauses the SLA clock. */
export async function updateTicket(fd) {
  const { supabase } = await requirePermission("tickets.manage");
  const id = text(fd, "id", 36);
  const status = text(fd, "status", 20);
  const priority = text(fd, "priority", 10);
  if (!TICKET_STATUSES.some(([s]) => s === status) || !PRIORITIES.some(([p]) => p === priority)) back(path(id), "Pick a valid status and priority.");
  const { data: t } = await supabase.from("tickets").select("*").eq("id", id).maybeSingle();
  if (!t) back("/admin/tickets", "Unknown ticket.");
  const assignee = text(fd, "assigned_to", 36);
  const category = text(fd, "category_id", 36);
  const now = new Date();
  const patch = { status, priority, assigned_to: isId(assignee) ? assignee : null, category_id: isId(category) ? category : null };
  if (status === "waiting_on_client" && !t.paused_at) patch.paused_at = now.toISOString();
  if (status !== "waiting_on_client" && t.paused_at) {
    const paused = now.getTime() - new Date(t.paused_at).getTime();
    const shift = (v) => (v ? new Date(new Date(v).getTime() + paused).toISOString() : v);
    Object.assign(patch, { paused_at: null, resolution_due: shift(t.resolution_due), first_response_due: t.first_responded_at ? t.first_response_due : shift(t.first_response_due) });
  }
  if (priority !== t.priority || patch.category_id !== t.category_id) {
    const due = await slaDue(supabase, t.centre_id, patch.category_id, priority, new Date(t.created_at));
    Object.assign(patch, { first_response_due: due.first_response_due, resolution_due: due.resolution_due });
  }
  if (["resolved", "closed"].includes(status) && !t.resolved_at) patch.resolved_at = now.toISOString();
  if (!["resolved", "closed"].includes(status)) patch.resolved_at = null;
  const { error } = await supabase.from("tickets").update(patch).eq("id", id);
  if (!error && status !== t.status) {
    await supabase.from("ticket_events").insert({ ticket_id: id, kind: "status", body: `Status: ${t.status.replace(/_/g, " ")} → ${status.replace(/_/g, " ")}`, author_kind: "staff" });
    if (t.requester_email) await sendEmail(t.requester_email, `[NH-${t.number}] ${status === "resolved" ? "Resolved" : "Update"}: ${t.subject}`,
      `Your ticket is now "${status.replace(/_/g, " ")}".${status === "resolved" ? " Please confirm and rate us on the portal." : ""}\n\n${BASE_URL}/portal/tickets/${id}`);
  }
  revalidatePath(path(id));
  back(path(id), friendly(error));
}

export async function escalateTicket(fd) {
  const { supabase } = await requirePermission("tickets.manage");
  const id = text(fd, "id", 36);
  const { data: t } = await supabase.from("tickets").select("escalation_level").eq("id", id).maybeSingle();
  if (!t || t.escalation_level >= 4) back(path(id), "Already at the top level.");
  const { error } = await supabase.from("tickets").update({ escalation_level: t.escalation_level + 1 }).eq("id", id);
  if (!error) await supabase.from("ticket_events").insert({ ticket_id: id, kind: "escalate", internal: true, author_kind: "staff", body: `Escalated to level ${t.escalation_level + 1} by staff.` });
  back(path(id), friendly(error));
}

/** Drafts a reply with Claude and stores it as an internal note for staff to edit and send. */
export async function draftReply(fd) {
  const { supabase } = await requirePermission("tickets.manage");
  const id = text(fd, "id", 36);
  if (!process.env.ANTHROPIC_API_KEY) back(path(id), "Set ANTHROPIC_API_KEY to use AI drafts.");
  const [{ data: t }, { data: events }, { data: canned }] = await Promise.all([
    supabase.from("tickets").select("subject, priority, status, ticket_categories(name), centres(name)").eq("id", id).maybeSingle(),
    supabase.from("ticket_events").select("body, author_kind, internal, kind").eq("ticket_id", id).order("created_at"),
    supabase.from("canned_replies").select("title, body").limit(30),
  ]);
  if (!t) back("/admin/tickets", "Unknown ticket.");
  const thread = (events || []).filter((e) => e.kind === "comment").map((e) => `${e.internal ? "[internal note] " : ""}${e.author_kind}: ${e.body}`).join("\n\n");
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  let draft = "";
  try {
    const res = await new Anthropic().beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: "You draft replies for NeoHub coworking support staff. Write only the reply to the client: short, warm, specific, no promises about timelines or money the thread does not support. Plain text, no sign-off.",
      messages: [{ role: "user", content: `Ticket: ${t.subject}\nCentre: ${t.centres?.name}\nCategory: ${t.ticket_categories?.name || "—"}\nPriority: ${t.priority}\n\nThread:\n${thread}\n\nHouse replies for tone:\n${(canned || []).map((c) => `- ${c.title}: ${c.body}`).join("\n")}` }],
    });
    if (res.stop_reason !== "refusal") draft = res.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
  } catch (e) {
    back(path(id), `AI draft failed: ${e?.message || "unknown error"}`);
  }
  if (!draft) back(path(id), "Claude did not return a draft.");
  await supabase.from("ticket_events").insert({ ticket_id: id, body: `AI draft — edit before sending:\n\n${draft}`, internal: true, author_kind: "staff" });
  back(path(id), null, "Draft added as an internal note.");
}
