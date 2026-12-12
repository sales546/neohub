"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { back, friendly, isEmail, isId, optText, text } from "@/lib/admin/form";
import { CONTACT_ROLES, DOC_KINDS, ONBOARDING_ITEMS } from "@/lib/admin/onboarding";
import { createServiceClient } from "@/lib/supabase/service";
import { GST_STATES } from "@/lib/billing";
import { BASE_URL } from "@/lib/seo/metadata";

const page = (id, tab) => `/admin/companies/${id}${tab ? `?tab=${tab}` : ""}`;

function profile(fd) {
  const gstin = text(fd, "gstin", 15).toUpperCase() || null;
  const pan = text(fd, "pan", 10).toUpperCase() || null;
  if (gstin && !/^[0-9]{2}[A-Z0-9]{13}$/.test(gstin)) return "GSTIN must be 15 characters starting with the state code.";
  if (pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) return "PAN must look like ABCDE1234F.";
  const state = gstin ? gstin.slice(0, 2) : text(fd, "state_code", 2);
  if (!GST_STATES[state]) return "Pick the client's state (place of supply).";
  const email = optText(fd, "billing_email", 160);
  if (email && !isEmail(email)) return "Billing email is not valid.";
  const legal = text(fd, "legal_name", 200);
  if (!legal) return "Legal name is required.";
  const centre = text(fd, "centre_id", 36);
  return {
    legal_name: legal, brand_name: optText(fd, "brand_name", 200), gstin, pan, state_code: state,
    billing_address: optText(fd, "billing_address", 500), billing_email: email, phone: optText(fd, "phone", 20),
    centre_id: isId(centre) ? centre : null, notes: optText(fd, "notes", 2000),
  };
}

export async function createCompany(fd) {
  const { supabase } = await requirePermission("crm.company.manage");
  const row = profile(fd);
  if (typeof row === "string") back("/admin/companies/new", row);
  const { data, error } = await supabase.from("companies").insert(row).select("id").single();
  if (error) back("/admin/companies/new", friendly(error));
  redirect(page(data.id));
}

export async function updateCompany(fd) {
  const { supabase } = await requirePermission("crm.company.manage");
  const id = text(fd, "id", 36);
  const row = profile(fd);
  if (typeof row === "string") back(page(id), row);
  const status = text(fd, "status", 20);
  if (["onboarding", "active", "exited"].includes(status)) row.status = status;
  const { data: before } = await supabase.from("companies").select("dpdp_consent_at").eq("id", id).maybeSingle();
  if (fd.get("dpdp_consent") === "on" && !before?.dpdp_consent_at) row.dpdp_consent_at = new Date().toISOString();
  if (fd.get("dpdp_consent") !== "on") row.dpdp_consent_at = null;
  const { error } = await supabase.from("companies").update(row).eq("id", id);
  revalidatePath(page(id));
  back(page(id), friendly(error), error ? undefined : "Saved.");
}

export async function addContact(fd) {
  const { supabase } = await requirePermission("crm.company.manage");
  const id = text(fd, "company_id", 36);
  const name = text(fd, "name", 120);
  const email = optText(fd, "email", 160);
  const role = text(fd, "role", 20);
  if (!name || (email && !isEmail(email)) || !CONTACT_ROLES.some(([r]) => r === role)) back(page(id, "contacts"), "Enter a name, a valid email and a role.");
  const { error } = await supabase.from("company_contacts").insert({ company_id: id, name, email, phone: optText(fd, "phone", 20), role });
  revalidatePath(page(id));
  back(page(id, "contacts"), friendly(error));
}

export async function deleteContact(fd) {
  const { supabase } = await requirePermission("crm.company.manage");
  const id = text(fd, "company_id", 36);
  const { error } = await supabase.from("company_contacts").delete().eq("id", text(fd, "id", 36)).eq("company_id", id);
  back(page(id, "contacts"), friendly(error));
}

export async function uploadDocument(fd) {
  const { supabase } = await requirePermission("crm.company.manage");
  const id = text(fd, "company_id", 36);
  const kind = text(fd, "kind", 30);
  const file = fd.get("file");
  if (!isId(id) || !DOC_KINDS.some(([k]) => k === kind)) back(page(id, "documents"), "Pick a document type.");
  if (!file || typeof file === "string" || !file.size) back(page(id, "documents"), "Choose a file.");
  if (file.size > 4 * 1024 * 1024) back(page(id, "documents"), "Files must be under 4 MB.");
  if (!/^(application\/pdf|image\/(png|jpe?g|webp))$/.test(file.type)) back(page(id, "documents"), "Upload a PDF or an image.");
  const safe = file.name.replace(/[^\w.\- ]/g, "_").slice(-120);
  const path = `${id}/${crypto.randomUUID().slice(0, 8)}-${safe}`;
  const { error: upErr } = await supabase.storage.from("company-documents").upload(path, file, { contentType: file.type });
  if (upErr) back(page(id, "documents"), `Upload failed: ${upErr.message}`);
  const expires = text(fd, "expires_on", 10);
  const { error } = await supabase.from("company_documents").insert({
    company_id: id, kind, file_path: path, file_name: file.name.slice(0, 200), expires_on: /^\d{4}-\d{2}-\d{2}$/.test(expires) ? expires : null,
  });
  revalidatePath(page(id));
  back(page(id, "documents"), friendly(error), error ? undefined : "Uploaded.");
}

export async function deleteDocument(fd) {
  const { supabase } = await requirePermission("crm.company.manage");
  const id = text(fd, "company_id", 36);
  const { data: doc } = await supabase.from("company_documents").select("file_path").eq("id", text(fd, "id", 36)).eq("company_id", id).maybeSingle();
  if (!doc) back(page(id, "documents"), "Unknown document.");
  const { error } = await supabase.from("company_documents").delete().eq("id", text(fd, "id", 36));
  if (!error) await createServiceClient().storage.from("company-documents").remove([doc.file_path]);
  back(page(id, "documents"), friendly(error));
}

export async function toggleOnboarding(fd) {
  const { supabase } = await requirePermission("crm.company.manage");
  const id = text(fd, "company_id", 36);
  const done = ONBOARDING_ITEMS.map(([k]) => k).filter((k) => fd.get(k) === "on");
  const { error } = await supabase.from("companies").update({ onboarding_done: done }).eq("id", id);
  back(page(id, "onboarding"), friendly(error), error ? undefined : "Checklist saved.");
}

/** Sends a Supabase invite email; the client sets a password and lands on /portal. */
export async function invitePortalUser(fd) {
  const { supabase } = await requirePermission("crm.company.manage");
  const id = text(fd, "company_id", 36);
  const email = text(fd, "email", 160).toLowerCase();
  const role = text(fd, "role", 10) === "admin" ? "admin" : "member";
  if (!isEmail(email)) back(page(id, "portal"), "Enter a valid email.");
  // Prove the user may manage this company before using the service client.
  const { data: company } = await supabase.from("companies").select("id").eq("id", id).maybeSingle();
  if (!company) back("/admin/companies", "Unknown client.");
  const service = createServiceClient();
  const { data: staffRow } = await service.from("admin_users").select("user_id").eq("email", email).maybeSingle();
  if (staffRow) back(page(id, "portal"), "That email belongs to a staff account.");
  let userId;
  const { data: invited, error: inviteErr } = await service.auth.admin.inviteUserByEmail(email, { redirectTo: `${BASE_URL}/portal/welcome` });
  if (invited?.user) userId = invited.user.id;
  else {
    // Already registered: look the user up instead of failing.
    const { data: list } = await service.auth.admin.listUsers({ page: 1, perPage: 1000 });
    userId = list?.users.find((u) => u.email?.toLowerCase() === email)?.id;
    if (!userId) back(page(id, "portal"), inviteErr?.message || "Could not invite.");
  }
  const { error } = await supabase.from("portal_users").upsert({ user_id: userId, company_id: id, email, name: optText(fd, "name", 120), role });
  revalidatePath(page(id));
  back(page(id, "portal"), friendly(error), error ? undefined : `Invite sent to ${email}.`);
}

export async function removePortalUser(fd) {
  const { supabase } = await requirePermission("crm.company.manage");
  const id = text(fd, "company_id", 36);
  const { error } = await supabase.from("portal_users").delete().eq("user_id", text(fd, "user_id", 36)).eq("company_id", id);
  back(page(id, "portal"), friendly(error));
}
