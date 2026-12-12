"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin";
import { back, friendly, isEmail, num, text } from "@/lib/admin/form";

export async function saveSettings(fd) {
  const { supabase } = await requirePermission("settings.manage");
  const billing = {
    billing_day: Math.min(28, Math.max(1, num(fd, "billing_day") || 1)),
    due_days: Math.max(0, num(fd, "due_days") || 0),
    sac: text(fd, "sac", 8) || "997212",
    gst_rate: num(fd, "gst_rate") ?? 18,
    late_fee_pct: Math.max(0, num(fd, "late_fee_pct") || 0),
    discount_approval_pct: Math.max(0, num(fd, "discount_approval_pct") || 0),
    bank_details: text(fd, "bank_details", 1000),
  };
  if (Object.values(billing).some((v) => Number.isNaN(v))) back("/admin/settings", "Numbers can't be negative.");
  const supportEmail = text(fd, "support_email", 160);
  if (supportEmail && !isEmail(supportEmail)) back("/admin/settings", "Support email is not valid.");
  const helpdesk = { support_email: supportEmail, ack_template: text(fd, "ack_template", 1000) || "We have received your request {ticket}." };
  const { error } = await supabase.from("app_settings").upsert([{ key: "billing", value: billing }, { key: "helpdesk", value: helpdesk }]);
  revalidatePath("/admin/settings");
  back("/admin/settings", friendly(error), "Settings saved.");
}

export async function toggleRule(fd) {
  const { supabase } = await requirePermission("automation.manage");
  const { error } = await supabase.from("automation_rules").update({ enabled: fd.get("on") === "1" }).eq("key", text(fd, "key", 40));
  revalidatePath("/admin/automation");
  back("/admin/automation", friendly(error));
}
