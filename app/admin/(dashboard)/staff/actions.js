"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin";
import { back, friendly, isEmail, isId, text } from "@/lib/admin/form";
import { ROLES } from "@/lib/admin/roles";
import { createServiceClient } from "@/lib/supabase/service";
import { BASE_URL } from "@/lib/seo/metadata";

const ROLE_KEYS = ROLES.map(([k]) => k);
const OWNER_ROLES = ["owner", "admin"];

/** Only owners may hand out or take away owner access, and nobody edits their own role. */
async function guard(targetRole, currentRole, selfId, targetId) {
  const { admin } = await requirePermission("staff.manage");
  if (selfId === targetId) back("/admin/staff", "You can't change your own access.");
  if ((OWNER_ROLES.includes(targetRole) || OWNER_ROLES.includes(currentRole)) && !OWNER_ROLES.includes(admin.role)) back("/admin/staff", "Only an owner can grant or change owner access.");
}

export async function inviteStaff(fd) {
  const { user } = await requirePermission("staff.manage");
  const email = text(fd, "email", 160).toLowerCase();
  const role = text(fd, "role", 30);
  if (!isEmail(email) || !ROLE_KEYS.includes(role)) back("/admin/staff", "Enter an email and pick a role.");
  await guard(role, null, user.id, null);
  const service = createServiceClient();
  const { data, error } = await service.auth.admin.inviteUserByEmail(email, { redirectTo: `${BASE_URL}/admin/login` });
  let userId = data?.user?.id;
  if (error) {
    // Already has an account (e.g. a portal user or re-invite): look them up instead.
    const { data: list } = await service.auth.admin.listUsers({ perPage: 1000 });
    userId = list?.users.find((u) => u.email?.toLowerCase() === email)?.id;
    if (!userId) back("/admin/staff", error.message);
  }
  const { error: e2 } = await service.from("admin_users").upsert({ user_id: userId, email, role });
  revalidatePath("/admin/staff");
  back("/admin/staff", friendly(e2), `Invited ${email}.`);
}

export async function setRole(fd) {
  const { user } = await requirePermission("staff.manage");
  const id = text(fd, "user_id", 36);
  const role = text(fd, "role", 30);
  if (!isId(id) || !ROLE_KEYS.includes(role)) back("/admin/staff", "Pick a role.");
  const service = createServiceClient();
  const { data: current } = await service.from("admin_users").select("role").eq("user_id", id).maybeSingle();
  await guard(role, current?.role, user.id, id);
  const { error } = await service.from("admin_users").update({ role }).eq("user_id", id);
  revalidatePath("/admin/staff");
  back("/admin/staff", friendly(error), "Role updated.");
}

export async function removeStaff(fd) {
  const { user } = await requirePermission("staff.manage");
  const id = text(fd, "user_id", 36);
  const service = createServiceClient();
  const { data: current } = await service.from("admin_users").select("role").eq("user_id", id).maybeSingle();
  await guard(null, current?.role, user.id, id);
  const { error } = await service.from("admin_users").delete().eq("user_id", id);
  revalidatePath("/admin/staff");
  back("/admin/staff", friendly(error), "Access removed. Their login stays, but the admin is closed to them.");
}

export async function addScope(fd) {
  const { supabase } = await requirePermission("staff.manage");
  const id = text(fd, "user_id", 36);
  const [kind, target] = text(fd, "target", 80).split(":");
  if (!isId(id) || !isId(target) || !["city", "centre"].includes(kind)) back("/admin/staff", "Pick a city or centre.");
  const { error } = await supabase.from("staff_scopes").insert({ user_id: id, [kind === "city" ? "city_id" : "centre_id"]: target });
  revalidatePath("/admin/staff");
  back("/admin/staff", friendly(error));
}

export async function removeScope(fd) {
  const { supabase } = await requirePermission("staff.manage");
  const { error } = await supabase.from("staff_scopes").delete().eq("id", text(fd, "id", 36));
  revalidatePath("/admin/staff");
  back("/admin/staff", friendly(error));
}

export async function toggleGrant(fd) {
  const { supabase } = await requirePermission("staff.manage");
  const role = text(fd, "role", 30);
  const permission = text(fd, "permission", 80);
  if (!ROLE_KEYS.includes(role) || OWNER_ROLES.includes(role)) back("/admin/staff/roles", "Owners always have every permission.");
  const on = fd.get("on") === "1";
  const { error } = on
    ? await supabase.from("role_permissions").insert({ role, permission })
    : await supabase.from("role_permissions").delete().eq("role", role).eq("permission", permission);
  revalidatePath("/admin/staff/roles");
  back("/admin/staff/roles", friendly(error));
}
