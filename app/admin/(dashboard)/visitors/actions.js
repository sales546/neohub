"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin";
import { back, friendly, isEmail, isId, optText, text } from "@/lib/admin/form";
import { sendEmail } from "@/lib/notify";

const ret = (fd) => `/admin/visitors?centre=${text(fd, "centre_id", 36)}`;

export async function addVisitor(fd) {
  const { supabase } = await requirePermission("visitors.manage");
  const centre = text(fd, "centre_id", 36);
  const name = text(fd, "name", 120);
  const kind = text(fd, "kind", 10) === "delivery" ? "delivery" : "visitor";
  const hostEmail = optText(fd, "host_email", 160);
  if (!isId(centre) || !name) back(ret(fd), "Name is required.");
  if (hostEmail && !isEmail(hostEmail)) back(ret(fd), "Host email is not valid.");
  const company = isId(text(fd, "company_id", 36)) ? text(fd, "company_id", 36) : null;
  const now = fd.get("now") === "on";
  const { error } = await supabase.from("visitors").insert({
    centre_id: centre, company_id: company, kind, name, phone: optText(fd, "phone", 20), host_name: optText(fd, "host_name", 120), host_email: hostEmail,
    notes: optText(fd, "notes", 300), checked_in_at: now ? new Date().toISOString() : null, expected_at: new Date().toISOString(),
  });
  if (!error && now && hostEmail) {
    await sendEmail(hostEmail, kind === "delivery" ? `A delivery has arrived for you: ${name}` : `${name} is here to see you`, `${kind === "delivery" ? "Please collect it from" : "They are waiting at"} the NeoHub front desk.`);
  }
  revalidatePath("/admin/visitors");
  back(ret(fd), friendly(error), now ? "Checked in and host notified." : "Added.");
}

export async function visitorIn(fd) {
  const { supabase } = await requirePermission("visitors.manage");
  const { data: v, error } = await supabase.from("visitors").update({ checked_in_at: new Date().toISOString() }).eq("id", text(fd, "id", 36)).is("checked_in_at", null).select("name, kind, host_email").maybeSingle();
  if (v?.host_email) await sendEmail(v.host_email, v.kind === "delivery" ? `A delivery has arrived for you: ${v.name}` : `${v.name} is here to see you`, "They are at the NeoHub front desk.");
  revalidatePath("/admin/visitors");
  back(ret(fd), friendly(error));
}

export async function visitorOut(fd) {
  const { supabase } = await requirePermission("visitors.manage");
  const { error } = await supabase.from("visitors").update({ checked_out_at: new Date().toISOString() }).eq("id", text(fd, "id", 36));
  revalidatePath("/admin/visitors");
  back(ret(fd), friendly(error));
}
