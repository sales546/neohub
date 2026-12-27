"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin";
import { back, friendly, isId, num, optText, text } from "@/lib/admin/form";
import { fromISTInput } from "@/lib/admin/time";
import { LEAD_SOURCES, LEAD_STAGES, stageLabel } from "@/lib/admin/leads";

const STAGES = LEAD_STAGES.map(([v]) => v).concat("qualified", "closed");
const SOURCES = LEAD_SOURCES.map(([v]) => v);
const idOrNull = (v) => (isId(v) ? v : null);

export async function createLead(fd) {
  const { supabase } = await requirePermission("crm.lead.update");
  const name = text(fd, "name", 120);
  const phone = text(fd, "phone", 20).replace(/[^\d+]/g, "");
  if (!name || phone.length < 10) back("/admin/leads/new", "Name and a 10-digit phone number are required.");
  const source = text(fd, "source", 20);
  const { data, error } = await supabase
    .from("leads")
    .insert({
      type: "contact", name, phone,
      email: optText(fd, "email", 160), company: optText(fd, "company", 160), subject: optText(fd, "subject", 500),
      source: SOURCES.includes(source) ? source : "other", centre_id: idOrNull(text(fd, "centre_id", 36)),
      seats_needed: num(fd, "seats_needed") || null, status: "new",
    })
    .select("id")
    .single();
  if (error) back("/admin/leads/new", friendly(error));
  revalidatePath("/admin/leads");
  back(`/admin/leads/${data.id}`);
}

export async function updateLead(fd) {
  const { supabase } = await requirePermission("crm.lead.update");
  const id = text(fd, "id", 36);
  const path = `/admin/leads/${id}`;
  if (!isId(id)) back("/admin/leads", "Unknown lead.");
  const status = text(fd, "status", 20);
  const source = text(fd, "source", 20);
  if (!STAGES.includes(status) || !SOURCES.includes(source)) back(path, "Pick a valid stage and source.");
  const lostReason = optText(fd, "lost_reason", 300);
  if (status === "lost" && !lostReason) back(path, "Add the reason this lead was lost.");
  const followUp = text(fd, "next_follow_up_at", 20);
  const tour = text(fd, "tour_at", 20);
  const { data: before } = await supabase.from("leads").select("status, tour_at").eq("id", id).maybeSingle();
  const { error } = await supabase
    .from("leads")
    .update({
      status, source, is_spam: status === "spam", lost_reason: lostReason,
      centre_id: idOrNull(text(fd, "centre_id", 36)), assigned_to: idOrNull(text(fd, "assigned_to", 36)),
      next_follow_up_at: followUp ? fromISTInput(followUp) : null, tour_at: tour ? fromISTInput(tour) : null,
      seats_needed: num(fd, "seats_needed") || null, notes: optText(fd, "notes", 2000),
    })
    .eq("id", id);
  if (!error && before && before.status !== status) {
    await supabase.from("lead_activities").insert({ lead_id: id, kind: "stage", body: `Stage: ${stageLabel(before.status)} → ${stageLabel(status)}` });
  }
  if (!error && tour && fromISTInput(tour) !== before?.tour_at) {
    await supabase.from("lead_activities").insert({ lead_id: id, kind: "tour", body: `Tour booked for ${tour.replace("T", " ")}` });
  }
  revalidatePath(path);
  revalidatePath("/admin/leads");
  back(path, friendly(error), error ? undefined : "Saved.");
}

/** The board's move: only the stage changes. Returns what went wrong, or null. */
export async function moveLead(id, status, reason) {
  const { supabase } = await requirePermission("crm.lead.update");
  if (!isId(id) || !STAGES.includes(status) || status === "spam") return "Pick a valid stage.";
  const lostReason = status === "lost" ? String(reason || "").trim().slice(0, 300) : null;
  if (status === "lost" && !lostReason) return "Add the reason this lead was lost.";
  const { data: before } = await supabase.from("leads").select("status").eq("id", id).maybeSingle();
  if (!before) return "This lead no longer exists.";
  const { data: saved, error } = await supabase.from("leads").update({ status, lost_reason: lostReason }).eq("id", id).select("id");
  if (error) return friendly(error);
  if (!saved?.length) return "Your role can't make this change.";
  if (before.status !== status) await supabase.from("lead_activities").insert({ lead_id: id, kind: "stage", body: `Stage: ${stageLabel(before.status)} → ${stageLabel(status)}` });
  revalidatePath("/admin", "layout");
  return null;
}

export async function addLeadNote(fd) {
  const { supabase } = await requirePermission("crm.lead.update");
  const id = text(fd, "lead_id", 36);
  const body = text(fd, "body", 2000);
  const kind = ["note", "call", "follow_up"].includes(text(fd, "kind", 20)) ? text(fd, "kind", 20) : "note";
  if (!isId(id) || !body) back(`/admin/leads/${id}`, "Write a note first.");
  const { error } = await supabase.from("lead_activities").insert({ lead_id: id, kind, body });
  revalidatePath(`/admin/leads/${id}`);
  back(`/admin/leads/${id}`, friendly(error));
}

/** Won lead -> client company with its first contact, then on to onboarding. */
export async function convertLead(fd) {
  const { supabase } = await requirePermission("crm.company.manage");
  const id = text(fd, "id", 36);
  const { data: lead } = await supabase.from("leads").select("*").eq("id", id).maybeSingle();
  if (!lead) back("/admin/leads", "Unknown lead.");
  const { data: existing } = await supabase.from("companies").select("id").eq("lead_id", id).maybeSingle();
  if (existing) back(`/admin/companies/${existing.id}`);
  const { data: company, error } = await supabase
    .from("companies")
    .insert({ legal_name: lead.company || lead.name, centre_id: lead.centre_id, lead_id: id, phone: lead.phone, billing_email: lead.email })
    .select("id")
    .single();
  if (error) back(`/admin/leads/${id}`, friendly(error));
  await supabase.from("company_contacts").insert({ company_id: company.id, name: lead.name, email: lead.email, phone: lead.phone, role: "admin" });
  await supabase.from("leads").update({ status: "won" }).eq("id", id);
  await supabase.from("lead_activities").insert({ lead_id: id, kind: "stage", body: "Converted to client" });
  revalidatePath("/admin/leads");
  back(`/admin/companies/${company.id}`);
}
