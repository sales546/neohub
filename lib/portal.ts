import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signedInUser } from "@/lib/supabase/session";

/** Signed-in client: their portal row and company. Anyone else (e.g. staff) is sent to the login page with a note, not signed out. */
export async function requirePortal() {
  const supabase = await createClient();
  const user = await signedInUser(supabase);
  if (!user) redirect("/portal/login");
  const { data: member, error } = await supabase.from("portal_users").select("user_id, email, name, role, company_id, companies(id, legal_name, centre_id, centres(name))").eq("user_id", user.id).maybeSingle();
  if (error) throw new Error(`Could not check portal access: ${error.message}`);
  if (!member) redirect("/portal/login?error=unauthorized");
  const company = member.companies as unknown as { id: string; legal_name: string; centre_id: string | null; centres: { name: string } | null };
  return { supabase, user, member, company, isAdmin: member.role === "admin" };
}
