import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createTicket } from "@/lib/helpdesk";
import { createServiceClient } from "@/lib/supabase/service";

// Inbound email webhook (Resend/Postmark/Cloudflare Email Workers etc. post JSON {from, subject, text}).
// "[NH-1234]" in the subject threads onto that ticket; anything else opens a new ticket for the sender's company.
const same = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function POST(req: Request) {
  const secret = process.env.INBOUND_EMAIL_SECRET;
  if (!secret || !same(req.headers.get("x-inbound-secret") || "", secret)) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const from = String(body?.from || "").match(/[^\s<>"]+@[^\s<>"]+/)?.[0]?.toLowerCase();
  const subject = String(body?.subject || "").slice(0, 200).trim() || "(no subject)";
  const text = String(body?.text || "").slice(0, 8000).trim();
  if (!from) return NextResponse.json({ error: "missing sender" }, { status: 400 });
  const service = createServiceClient();

  const number = Number(subject.match(/\[NH-(\d+)\]/)?.[1]);
  if (number) {
    const { data: t } = await service.from("tickets").select("id, status, paused_at, resolution_due, requester_email, company_id").eq("number", number).maybeSingle();
    if (t) {
      await service.from("ticket_events").insert({ ticket_id: t.id, body: text || subject, author_kind: "client", author_id: null });
      if (["waiting_on_client", "resolved"].includes(t.status)) {
        const paused = t.paused_at ? Date.now() - new Date(t.paused_at).getTime() : 0;
        await service.from("tickets").update({
          status: "open", paused_at: null, resolved_at: null,
          resolution_due: t.resolution_due && paused ? new Date(new Date(t.resolution_due).getTime() + paused).toISOString() : t.resolution_due,
        }).eq("id", t.id);
      }
      return NextResponse.json({ ok: true, threaded: number });
    }
  }

  const { data: contact } = await service.from("company_contacts").select("company_id").ilike("email", from).limit(1).maybeSingle();
  const { data: company } = await service.from("companies").select("id, centre_id")
    .eq(contact ? "id" : "billing_email", contact ? contact.company_id : from).limit(1).maybeSingle();
  const centre = company?.centre_id || process.env.INBOUND_DEFAULT_CENTRE_ID;
  if (!centre) return NextResponse.json({ ok: true, ignored: "unknown sender and no INBOUND_DEFAULT_CENTRE_ID" });
  const res = await createTicket(service, {
    centre_id: centre, company_id: company?.id || null, subject, body: text, source: "email", requester_email: from, author_kind: "client",
  });
  return "error" in res && res.error ? NextResponse.json({ error: res.error.message }, { status: 500 }) : NextResponse.json({ ok: true, ticket: res.number });
}
