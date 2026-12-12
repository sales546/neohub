import crypto from "node:crypto";

// Razorpay Payment Links. Inactive until RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are set.
export const razorpayReady = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export async function createPaymentLink(o: { invoiceId: string; number: string; amount: number; name: string; email?: string | null; phone?: string | null; callbackUrl: string }) {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/payment_links", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: Math.round(o.amount * 100), currency: "INR", accept_partial: false, reference_id: o.invoiceId,
      description: `NeoHub invoice ${o.number}`, customer: { name: o.name, email: o.email || undefined, contact: o.phone || undefined },
      notify: { email: Boolean(o.email), sms: false }, callback_url: o.callbackUrl, callback_method: "get",
    }),
  });
  const body = await res.json();
  return res.ok ? { url: body.short_url as string } : { error: body?.error?.description || `Razorpay error ${res.status}` };
}

/** Webhook signature: HMAC-SHA256 of the raw body with the webhook secret, compared in constant time. */
export function verifyWebhook(raw: string, signature: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  return expected.length === signature.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}
