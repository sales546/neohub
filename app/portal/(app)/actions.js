"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { BOOKING_OVERLAP, creditsLeft } from "@/lib/admin/bookings";
import { back, friendly, isDate, isEmail, isId, num, optText, text } from "@/lib/admin/form";
import { DOC_KINDS } from "@/lib/admin/onboarding";
import { fromISTInput } from "@/lib/admin/time";
import { createTicket, PRIORITIES } from "@/lib/helpdesk";
import { notifyUsers, staffForCentre } from "@/lib/notify";
import { requirePortal } from "@/lib/portal";
import { BASE_URL } from "@/lib/seo/metadata";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

export async function signOut() {
  await (await createClient()).auth.signOut();
  redirect("/portal/login");
}

export async function newTicket(fd) {
  const { supabase, company, member } = await requirePortal();
  const subject = text(fd, "subject", 200);
  const priority = PRIORITIES.some(([p]) => p === text(fd, "priority", 10)) ? text(fd, "priority", 10) : "medium";
  if (!subject || !company.centre_id) back("/portal/tickets/new", company.centre_id ? "Add a subject." : "Your account has no centre yet; please call the front desk.");
  const category = text(fd, "category_id", 36);
  const res = await createTicket(supabase, {
    centre_id: company.centre_id, company_id: company.id, category_id: isId(category) ? category : null, priority, subject, body: text(fd, "body", 4000),
    source: "portal", requester_name: member.name, requester_email: member.email, author_kind: "client",
  });
  if ("error" in res && res.error) back("/portal/tickets/new", friendly(res.error));
  redirect(`/portal/tickets/${res.id}`);
}

export async function replyTicket(fd) {
  const { supabase } = await requirePortal();
  const id = text(fd, "id", 36);
  const body = text(fd, "body", 4000);
  if (!body) back(`/portal/tickets/${id}`, "Write a message.");
  const { data: t } = await supabase.from("tickets").select("number, subject, centre_id, assigned_to, status").eq("id", id).maybeSingle();
  if (!t) back("/portal/tickets", "Unknown ticket.");
  const { error } = await supabase.from("ticket_events").insert({ ticket_id: id, body, author_kind: "client", kind: "comment" });
  if (!error && ["waiting_on_client", "resolved"].includes(t.status)) await supabase.from("tickets").update({ status: "open" }).eq("id", id);
  if (!error) {
    const service = createServiceClient();
    await notifyUsers(service, t.assigned_to ? [t.assigned_to] : await staffForCentre(service, t.centre_id, ["centre_manager"]), `Client replied on #${t.number}`, t.subject, `/admin/tickets/${id}`);
  }
  revalidatePath(`/portal/tickets/${id}`);
  back(`/portal/tickets/${id}`, friendly(error));
}

export async function rateTicket(fd) {
  const { supabase } = await requirePortal();
  const id = text(fd, "id", 36);
  const rating = Number(text(fd, "rating", 1));
  if (!(rating >= 1 && rating <= 5)) back(`/portal/tickets/${id}`, "Pick 1 to 5 stars.");
  const { data: t } = await supabase.from("tickets").select("status").eq("id", id).maybeSingle();
  const { error } = await supabase.from("tickets").update({ rating, rating_comment: optText(fd, "comment", 500), ...(t?.status === "resolved" ? { status: "closed" } : {}) }).eq("id", id);
  revalidatePath(`/portal/tickets/${id}`);
  back(`/portal/tickets/${id}`, friendly(error), "Thanks for the feedback.");
}

export async function bookRoom(fd) {
  const { supabase, company } = await requirePortal();
  const day = text(fd, "day", 10);
  const ret = `/portal/bookings?day=${day}`;
  const unit = text(fd, "inventory_unit_id", 36);
  const start = fromISTInput(`${day}T${text(fd, "start", 5)}`);
  const hours = num(fd, "hours");
  if (!isId(unit) || !start || !hours || Number.isNaN(hours)) back(ret, "Pick a room, a start time and how long.");
  if (new Date(start).getTime() < Date.now()) back(ret, "Pick a time in the future.");
  const { left } = await creditsLeft(supabase, company.id, day.slice(0, 7));
  if (left < hours) back(ret, `You have ${left} credit hour(s) left this month. Call the front desk to book paid hours.`);
  const { error } = await supabase.from("bookings").insert({
    centre_id: company.centre_id, inventory_unit_id: unit, kind: "room", company_id: company.id, starts_at: start,
    ends_at: new Date(new Date(start).getTime() + hours * 3600000).toISOString(), credits_hours: hours, amount: 0,
  });
  revalidatePath("/portal/bookings");
  back(ret, error?.code === "23P01" ? BOOKING_OVERLAP : friendly(error), "Booked.");
}

export async function cancelBooking(fd) {
  const { supabase } = await requirePortal();
  const { error } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", text(fd, "id", 36));
  revalidatePath("/portal/bookings");
  back("/portal/bookings", friendly(error), "Cancelled.");
}

export async function preRegister(fd) {
  const { supabase, company, member } = await requirePortal();
  const name = text(fd, "name", 120);
  const day = text(fd, "day", 10);
  const at = fromISTInput(`${day}T${text(fd, "time", 5) || "10:00"}`);
  if (!name || !isDate(day) || !at) back("/portal/visitors", "Name, date and time are required.");
  const { data, error } = await supabase.from("visitors").insert({
    centre_id: company.centre_id, company_id: company.id, kind: text(fd, "kind", 10) === "delivery" ? "delivery" : "visitor", name,
    phone: optText(fd, "phone", 20), host_name: member.name || member.email, host_email: member.email, expected_at: at, notes: optText(fd, "notes", 300),
  }).select("pass_code").single();
  revalidatePath("/portal/visitors");
  back("/portal/visitors", friendly(error), data ? `Registered. Share pass code ${data.pass_code} with your guest.` : undefined);
}

export async function uploadDocument(fd) {
  const { supabase, company, isAdmin } = await requirePortal();
  if (!isAdmin) back("/portal/documents", "Only your company's portal admin can upload.");
  const kind = text(fd, "kind", 30);
  const file = fd.get("file");
  if (!DOC_KINDS.some(([k]) => k === kind)) back("/portal/documents", "Pick a document type.");
  if (!file || typeof file === "string" || !file.size) back("/portal/documents", "Choose a file.");
  if (file.size > 4 * 1024 * 1024 || !/^(application\/pdf|image\/(png|jpe?g|webp))$/.test(file.type)) back("/portal/documents", "Upload a PDF or image under 4 MB.");
  const path = `${company.id}/${crypto.randomUUID().slice(0, 8)}-${file.name.replace(/[^\w.\- ]/g, "_").slice(-120)}`;
  const { error: up } = await supabase.storage.from("company-documents").upload(path, file, { contentType: file.type });
  if (up) back("/portal/documents", `Upload failed: ${up.message}`);
  const expires = text(fd, "expires_on", 10);
  const { error } = await supabase.from("company_documents").insert({ company_id: company.id, kind, file_path: path, file_name: file.name.slice(0, 200), expires_on: isDate(expires) ? expires : null });
  revalidatePath("/portal/documents");
  back("/portal/documents", friendly(error), "Uploaded.");
}

/** Portal admins invite colleagues. The service client writes portal_users after checking the caller is a portal admin. */
export async function inviteMember(fd) {
  const { company, isAdmin } = await requirePortal();
  if (!isAdmin) back("/portal/team", "Only your portal admin can invite people.");
  const email = text(fd, "email", 160).toLowerCase();
  if (!isEmail(email)) back("/portal/team", "Enter a valid email.");
  const service = createServiceClient();
  const { data: staff } = await service.from("admin_users").select("user_id").eq("email", email).maybeSingle();
  if (staff) back("/portal/team", "That email can't be used for the portal.");
  const { data: invited, error: inviteErr } = await service.auth.admin.inviteUserByEmail(email, { redirectTo: `${BASE_URL}/portal/welcome` });
  let userId = invited?.user?.id;
  if (!userId) {
    const { data: list } = await service.auth.admin.listUsers({ page: 1, perPage: 1000 });
    userId = list?.users.find((u) => u.email?.toLowerCase() === email)?.id;
    if (!userId) back("/portal/team", inviteErr?.message || "Could not invite.");
  }
  const { data: existing } = await service.from("portal_users").select("company_id").eq("user_id", userId).maybeSingle();
  if (existing && existing.company_id !== company.id) back("/portal/team", "That person already belongs to another company.");
  const { error } = await service.from("portal_users").upsert({ user_id: userId, company_id: company.id, email, name: optText(fd, "name", 120), role: text(fd, "role", 10) === "admin" ? "admin" : "member" });
  revalidatePath("/portal/team");
  back("/portal/team", friendly(error), `Invite sent to ${email}.`);
}

export async function removeMember(fd) {
  const { supabase } = await requirePortal();
  const { data, error } = await supabase.from("portal_users").delete().eq("user_id", text(fd, "user_id", 36)).select("user_id");
  revalidatePath("/portal/team");
  back("/portal/team", error ? friendly(error) : data?.length ? null : "You can't remove that person.", "Removed.");
}

export async function toggleRsvp(fd) {
  const { supabase, user } = await requirePortal();
  const id = text(fd, "event_id", 36);
  const { error } = fd.get("going") === "1"
    ? await supabase.from("event_rsvps").insert({ event_id: id })
    : await supabase.from("event_rsvps").delete().eq("event_id", id).eq("user_id", user.id);
  revalidatePath("/portal/community");
  back("/portal/community", friendly(error));
}
