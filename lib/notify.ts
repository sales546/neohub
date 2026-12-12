import type { SupabaseClient } from "@supabase/supabase-js";

// Outbound messages. Each sender is a no-op (returns skipped) until its keys are set, so nothing breaks before setup.

export async function sendEmail(to: string | string[], subject: string, text: string, replyTo?: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { skipped: true as const };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, text, reply_to: replyTo }),
  });
  if (!res.ok) return { error: `Email failed (${res.status})` };
  return { ok: true as const };
}

/** WhatsApp Cloud API template message. Business-initiated messages must use an approved template. */
export async function sendWhatsApp(phone: string, template: string, params: string[]) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_ID;
  if (!token || !phoneId) return { skipped: true as const };
  const to = phone.replace(/\D/g, "").replace(/^0/, "").replace(/^(\d{10})$/, "91$1");
  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: { name: template, language: { code: "en" }, components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }] },
    }),
  });
  return res.ok ? { ok: true as const } : { error: `WhatsApp failed (${res.status})` };
}

/** In-app alert for staff users (service client: notifications have no insert policy). */
export async function notifyUsers(service: SupabaseClient, userIds: string[], title: string, body?: string, link?: string) {
  const unique = [...new Set(userIds.filter(Boolean))];
  if (!unique.length) return;
  await service.from("notifications").insert(unique.map((user_id) => ({ user_id, title, body, link })));
}

/** Staff with one of these roles who can reach the centre (owners always included). */
export async function staffForCentre(service: SupabaseClient, centreId: string | null, roles: string[]) {
  const { data: staff } = await service.from("admin_users").select("user_id, role");
  const { data: scopes } = await service.from("staff_scopes").select("user_id, city_id, centre_id");
  const { data: centre } = centreId ? await service.from("centres").select("city_id").eq("id", centreId).maybeSingle() : { data: null };
  return (staff || [])
    .filter((s) => ["owner", "admin"].includes(s.role) || (roles.includes(s.role) && (!centreId || (scopes || []).some(
      (sc) => sc.user_id === s.user_id && (sc.centre_id === centreId || (centre && sc.city_id === centre.city_id))))))
    .map((s) => s.user_id as string);
}
