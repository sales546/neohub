"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin";
import { BOOKING_OVERLAP, creditsLeft } from "@/lib/admin/bookings";
import { back, friendly, isId, num, optText, text } from "@/lib/admin/form";
import { fromISTInput } from "@/lib/admin/time";

export async function createBooking(fd) {
  const { supabase } = await requirePermission("bookings.manage");
  const day = text(fd, "day", 10);
  const ret = `/admin/bookings?day=${day}&centre=${text(fd, "centre_id", 36)}`;
  const unit = text(fd, "inventory_unit_id", 36);
  const start = fromISTInput(`${day}T${text(fd, "start", 5)}`);
  const hours = num(fd, "hours");
  if (!isId(unit) || !start || !hours || Number.isNaN(hours)) back(ret, "Pick a room, a start time and how long.");
  const { data: room } = await supabase.from("inventory_units").select("centre_id, hourly_rate").eq("id", unit).maybeSingle();
  if (!room) back(ret, "Unknown room.");
  const company = isId(text(fd, "company_id", 36)) ? text(fd, "company_id", 36) : null;
  const guest = optText(fd, "guest_name", 120);
  if (!company && !guest) back(ret, "Pick a client or enter a guest name.");
  const useCredits = company && fd.get("use_credits") === "on";
  if (useCredits) {
    const { left } = await creditsLeft(supabase, company, day.slice(0, 7));
    if (left < hours) back(ret, `Only ${left} credit hour(s) left this month.`);
  }
  const { error } = await supabase.from("bookings").insert({
    centre_id: room.centre_id, inventory_unit_id: unit, kind: "room", company_id: company, guest_name: guest, guest_phone: optText(fd, "guest_phone", 20),
    starts_at: start, ends_at: new Date(new Date(start).getTime() + hours * 3600000).toISOString(),
    credits_hours: useCredits ? hours : 0, amount: useCredits ? 0 : Math.round(Number(room.hourly_rate || 0) * hours * 100) / 100,
  });
  revalidatePath("/admin/bookings");
  back(ret, error?.code === "23P01" ? BOOKING_OVERLAP : friendly(error), "Booked.");
}

export async function cancelBooking(fd) {
  const { supabase } = await requirePermission("bookings.manage");
  const { error } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", text(fd, "id", 36)).is("invoice_id", null);
  revalidatePath("/admin/bookings");
  back(text(fd, "ret", 200).startsWith("/admin/bookings") ? text(fd, "ret", 200) : "/admin/bookings", friendly(error), "Cancelled.");
}
