import { createServiceClient } from "@/lib/supabase/service";

/** Staff for "assign to" pickers. Uses the service client because only staff managers can read admin_users. */
export async function listStaff(): Promise<{ user_id: string; email: string; role: string }[]> {
  try {
    const { data } = await createServiceClient().from("admin_users").select("user_id, email, role").order("email");
    return data || [];
  } catch {
    return [];
  }
}
