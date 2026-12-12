import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { planLabel } from "@/lib/admin/contracts";
import { fmtDate } from "@/lib/admin/time";
import { inr } from "@/lib/billing";
import PrintSheet from "@/components/admin/PrintSheet";

// shortcut: generic agreement wording; have the CA/lawyer supply the final template text.
export default async function PrintAgreement({ params }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase } = await requirePermission("contracts.read");
  const { data: k } = await supabase.from("contracts")
    .select("*, companies(legal_name, gstin, pan, billing_address), centres(name, address, gst_registrations(gstin, legal_entities(name)))")
    .eq("id", id).maybeSingle();
  if (!k) notFound();
  const entity = k.centres?.gst_registrations?.legal_entities?.name || "NeoHub";
  return (
    <PrintSheet>
      <h1 className="text-center text-xl font-semibold">Workspace Services Agreement</h1>
      <p className="mt-6">This agreement is between <strong>{entity}</strong>{k.centres?.gst_registrations?.gstin ? ` (GSTIN ${k.centres.gst_registrations.gstin})` : ""} (“NeoHub”) and <strong>{k.companies?.legal_name}</strong>{k.companies?.gstin ? ` (GSTIN ${k.companies.gstin})` : ""}{k.companies?.billing_address ? `, ${k.companies.billing_address}` : ""} (“Client”).</p>
      <ol className="mt-4 list-decimal space-y-2 pl-5">
        <li><strong>Space:</strong> {planLabel(k.plan)}, {k.seats} seat(s) at {k.centres?.name}, {k.centres?.address}.</li>
        <li><strong>Term:</strong> from {fmtDate(k.starts_on)}{k.ends_on ? ` to ${fmtDate(k.ends_on)}` : ", continuing month to month"}. Lock-in: {k.lock_in_months} month(s).</li>
        <li><strong>Fee:</strong> {inr(k.monthly_rate)} per month plus GST, invoiced monthly in advance and payable within the due date on the invoice. The fee increases by {Number(k.escalation_pct)}% on each anniversary.</li>
        <li><strong>Security deposit:</strong> {inr(k.deposit_amount)}, interest-free and refundable at exit after deducting any dues or damage.</li>
        <li><strong>Notice:</strong> either party may end this agreement with {k.notice_days} days’ written notice, but not before the lock-in ends.</li>
        {k.monthly_credits_hours ? <li><strong>Meeting rooms:</strong> {k.monthly_credits_hours} hour(s) per month included; extra use is billed.</li> : null}
        <li><strong>TDS:</strong> where the Client deducts TDS, it will share Form 16A each quarter.</li>
        <li><strong>House rules:</strong> the Client follows the centre’s rules on access, conduct and use of common areas.</li>
      </ol>
      {k.notes ? <p className="mt-4 whitespace-pre-wrap">{k.notes}</p> : null}
      <div className="mt-16 grid grid-cols-2 gap-12">
        <div className="border-t pt-2">For {entity}<br />Authorised signatory</div>
        <div className="border-t pt-2">For {k.companies?.legal_name}<br />Authorised signatory</div>
      </div>
    </PrintSheet>
  );
}
