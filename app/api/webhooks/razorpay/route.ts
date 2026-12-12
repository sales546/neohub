import { NextResponse } from "next/server";
import { verifyWebhook } from "@/lib/razorpay";
import { createServiceClient } from "@/lib/supabase/service";

// Razorpay "payment_link.paid": records the payment on the invoice named in reference_id.
// gateway_payment_id is unique, so Razorpay's retries can't double-count.
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get("x-razorpay-signature"))) return NextResponse.json({ error: "bad signature" }, { status: 401 });
  const event = JSON.parse(raw);
  if (event.event !== "payment_link.paid") return NextResponse.json({ ok: true, ignored: event.event });
  const invoiceId = event.payload?.payment_link?.entity?.reference_id;
  const payment = event.payload?.payment?.entity;
  if (!invoiceId || !payment?.id) return NextResponse.json({ error: "missing ids" }, { status: 400 });
  const paidOn = new Date(((payment.created_at || Date.now() / 1000) * 1000) + 330 * 60000).toISOString().slice(0, 10);
  const { error } = await createServiceClient().from("payments").insert({
    invoice_id: invoiceId, amount: payment.amount / 100, method: "razorpay", reference: payment.id, gateway_payment_id: payment.id, paid_on: paidOn,
    notes: "Paid online via Razorpay payment link",
  });
  if (error && error.code !== "23505") return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
