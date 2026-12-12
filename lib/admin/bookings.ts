import type { SupabaseClient } from "@supabase/supabase-js";

/** Meeting-room credit hours left this month for a company: contract allowance minus credit bookings. */
export async function creditsLeft(supabase: SupabaseClient, companyId: string, month: string) {
  const next = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1)).toISOString();
  const [{ data: contracts }, { data: used }] = await Promise.all([
    supabase.from("contracts").select("monthly_credits_hours").eq("company_id", companyId).in("status", ["active", "notice"]),
    supabase.from("bookings").select("credits_hours").eq("company_id", companyId).neq("status", "cancelled")
      .gte("starts_at", `${month}-01T00:00:00+05:30`).lt("starts_at", next),
  ]);
  const allowance = (contracts || []).reduce((s, c) => s + Number(c.monthly_credits_hours || 0), 0);
  const spent = (used || []).reduce((s, b) => s + Number(b.credits_hours || 0), 0);
  return { allowance, spent, left: Math.max(0, allowance - spent) };
}

export const BOOKING_OVERLAP = "That room is already booked for part of that time.";
