import { cache } from "react";
import { loadLocations } from "@/lib/admin/scope";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";

/** Who the session cookie says this is. Not proof: it only lets the role lookup start before getUser has confirmed it. */
function claimedUserId(token: string | undefined): string | null {
  try {
    return JSON.parse(Buffer.from(token!.split(".")[1], "base64url").toString()).sub;
  } catch {
    return null;
  }
}

/** One check per page view: the layout and the page share it. */
export const requireAdmin = cache(async () => {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const claimed = claimedUserId(session?.access_token);
  const roleOf = (id: string) => supabase.from("admin_users").select("user_id, email, role").eq("user_id", id).maybeSingle();
  void loadLocations(supabase); // the layout and most pages need it; starting now saves them a round trip

  // shortcut: reads every role's permissions (about 200 rows) to save a round trip; filter by role again past 1000 rows.
  const [{ data: { user } }, early, { data: grants, error }] = await Promise.all([
    supabase.auth.getUser(),
    claimed ? roleOf(claimed) : null,
    supabase.from("role_permissions").select("role, permission"),
  ]);

  if (!user) {
    redirect("/admin/login");
  }

  const { data: admin, error: adminError } = early && user.id === claimed ? early : await roleOf(user.id);
  // Menu pages preload, so this runs often: a failed lookup must not look like "not an admin" and sign the person out.
  if (adminError) throw new Error(`Could not check admin access: ${adminError.message}`);

  if (!admin) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=unauthorized");
  }

  // shortcut: before the phase 0.5 migration exists, legacy 'admin' keeps full access; remove once migrated everywhere.
  const permissions = new Set<string>(
    error ? (admin.role === "admin" ? ["*"] : []) : (grants || []).filter((g) => g.role === admin.role).map((g) => g.permission),
  );
  const can = (permission: string) => permissions.has("*") || permissions.has(permission);

  return { supabase, user, admin, permissions: [...permissions], can };
});

/** Same as requireAdmin, but 404s for staff whose role lacks the permission. */
export async function requirePermission(permission: string) {
  const session = await requireAdmin();
  if (!session.can(permission)) notFound();
  return session;
}
