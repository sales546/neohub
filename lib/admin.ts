import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";

export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: admin } = await supabase
    .from("admin_users")
    .select("user_id, email, role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!admin) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=unauthorized");
  }

  const { data: grants, error } = await supabase.from("role_permissions").select("permission").eq("role", admin.role);
  // shortcut: before the phase 0.5 migration exists, legacy 'admin' keeps full access; remove once migrated everywhere.
  const permissions = new Set<string>(
    error ? (admin.role === "admin" ? ["*"] : []) : (grants || []).map((g) => g.permission),
  );
  const can = (permission: string) => permissions.has("*") || permissions.has(permission);

  return { supabase, user, admin, permissions: [...permissions], can };
}

/** Same as requireAdmin, but 404s for staff whose role lacks the permission. */
export async function requirePermission(permission: string) {
  const session = await requireAdmin();
  if (!session.can(permission)) notFound();
  return session;
}
