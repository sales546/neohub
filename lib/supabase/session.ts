import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The signed-in user, or null when there really is none. Throws when the check itself failed
 * (network, server error, rate limit), so a dropped connection is never taken for a sign-out.
 */
export async function signedInUser(supabase: SupabaseClient) {
  const { data, error } = await supabase.auth.getUser();
  if (error && (!error.status || error.status >= 500 || error.status === 429)) {
    throw new Error(`Could not check the sign-in: ${error.message}`);
  }
  return data.user;
}
