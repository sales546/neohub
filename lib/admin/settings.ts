import type { SupabaseClient } from "@supabase/supabase-js";

export const DEFAULT_SETTINGS = {
  billing: { billing_day: 1, due_days: 7, sac: "997212", gst_rate: 18, late_fee_pct: 0, discount_approval_pct: 10, bank_details: "" },
  helpdesk: { support_email: "", ack_template: "We have received your request {ticket}. Our team will respond within {first_response}." },
};
type Key = keyof typeof DEFAULT_SETTINGS;

export async function getSettings<K extends Key>(supabase: SupabaseClient, key: K): Promise<(typeof DEFAULT_SETTINGS)[K]> {
  const { data } = await supabase.from("app_settings").select("value").eq("key", key).maybeSingle();
  return { ...DEFAULT_SETTINGS[key], ...(data?.value || {}) };
}
