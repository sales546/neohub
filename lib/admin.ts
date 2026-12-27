import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadLocations } from "@/lib/admin/scope";
import { createClient } from "@/lib/supabase/server";
import { signedInUser } from "@/lib/supabase/session";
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
  void loadLocations(supabase); // the layout and most pages need it; starting now saves them a round trip
  return checkAdmin(supabase);
});

/** Throws when the check cannot be made: only a clear "not an admin" may sign someone out. */
export async function checkAdmin(supabase: SupabaseClient) {
  const { data: { session } } = await supabase.auth.getSession();
  const claimed = claimedUserId(session?.access_token);
  const roleOf = (id: string) => supabase.from("admin_users").select("user_id, email, role").eq("user_id", id).maybeSingle();

  // shortcut: reads every role's permissions (about 200 rows) to save a round trip; filter by role again past 1000 rows.
  const [user, early, { data: grants, error }] = await Promise.all([
    signedInUser(supabase),
    claimed ? roleOf(claimed) : null,
    supabase.from("role_permissions").select("role, permission"),
  ]);

  if (!user) {
    redirect("/admin/login");
  }

  const { data: admin, error: adminError } = early && user.id === claimed ? early : await roleOf(user.id);
  if (adminError) throw new Error(`Could not check admin access: ${adminError.message}`);

  if (!admin) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=unauthorized");
  }

  // Only a missing table (not migrated yet) may fall through to the legacy rule below.
  if (error && !["42P01", "PGRST205"].includes(error.code)) throw new Error(`Could not check permissions: ${error.message}`);
  // shortcut: before the phase 0.5 migration exists, legacy 'admin' keeps full access; remove once migrated everywhere.
  const permissions = new Set<string>(
    error ? (admin.role === "admin" ? ["*"] : []) : (grants || []).filter((g) => g.role === admin.role).map((g) => g.permission),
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
