import { fmtDate } from "@/lib/admin/time";
import { GST_STATES, inr, rupeesInWords } from "@/lib/billing";

/** GST invoice layout shared by the admin and the client portal print pages. */
export default function InvoiceDocument({ inv, lines, bankDetails }) {
  const reg = inv.gst_registrations;
  const title = inv.kind === "proforma" ? "Proforma Invoice" : "Tax Invoice";
  return (
    <>
      <header className="flex items-start justify-between border-b pb-4">
        <div>
          <img src="/assets/logo_67f6779b.png" alt="NeoHub" className="mb-2 h-8 w-auto" />
          <p className="font-semibold">{reg?.legal_entities?.name || "NeoHub"}</p>
          {reg?.registered_address ? <p>{reg.registered_address}</p> : null}
          {reg ? <p>GSTIN {reg.gstin} · {reg.state} ({reg.state_code})</p> : null}
          {reg?.legal_entities?.pan ? <p>PAN {reg.legal_entities.pan}</p> : null}
        </div>
        <div className="text-right">
          <h1 className="text-xl font-semibold">{title}</h1>
          <p>No. <strong>{inv.number || "DRAFT"}</strong></p>
          <p>Date {fmtDate(inv.issue_date)} · Due {fmtDate(inv.due_date)}</p>
          {inv.period_start ? <p>Period {fmtDate(inv.period_start)} – {fmtDate(inv.period_end)}</p> : null}
        </div>
      </header>
      <section className="mt-4 grid grid-cols-2 gap-6">
        <div>
          <p className="text-xs uppercase text-gray-500">Bill to</p>
          <p className="font-semibold">{inv.companies?.legal_name}</p>
          {inv.companies?.billing_address ? <p className="whitespace-pre-wrap">{inv.companies.billing_address}</p> : null}
          {inv.companies?.gstin ? <p>GSTIN {inv.companies.gstin}</p> : <p>Unregistered</p>}
        </div>
        <div>
          <p className="text-xs uppercase text-gray-500">Place of supply</p>
          <p>{GST_STATES[inv.place_of_supply]} ({inv.place_of_supply})</p>
          <p className="mt-2 text-xs uppercase text-gray-500">Centre</p>
          <p>{inv.centres?.name}</p>
        </div>
      </section>
      <table className="mt-6 w-full border-collapse">
        <thead><tr className="border-b text-left"><th className="py-2">Description</th><th>SAC</th><th className="text-right">Qty</th><th className="text-right">Rate</th><th className="text-right">Amount</th></tr></thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.id} className="border-b align-top"><td className="py-2 capitalize">{l.description}</td><td>{l.sac || "—"}</td><td className="text-right">{Number(l.quantity)}</td><td className="text-right">{inr(l.rate)}</td><td className="text-right">{inr(l.amount)}</td></tr>
          ))}
        </tbody>
      </table>
      <table className="mt-4 ml-auto w-72">
        <tbody>
          <tr><td>Taxable value</td><td className="text-right">{inr(inv.subtotal)}</td></tr>
          {Number(inv.igst) ? <tr><td>IGST</td><td className="text-right">{inr(inv.igst)}</td></tr> : <><tr><td>CGST</td><td className="text-right">{inr(inv.cgst)}</td></tr><tr><td>SGST</td><td className="text-right">{inr(inv.sgst)}</td></tr></>}
          {Number(inv.non_taxable) ? <tr><td>Not taxable</td><td className="text-right">{inr(inv.non_taxable)}</td></tr> : null}
          <tr><td>Round off</td><td className="text-right">{inr(inv.round_off)}</td></tr>
          <tr className="border-t font-semibold"><td className="pt-1">Total</td><td className="pt-1 text-right">{inr(inv.total)}</td></tr>
        </tbody>
      </table>
      <p className="mt-2 text-right text-xs">{rupeesInWords(Number(inv.total))}</p>
      {inv.notes ? <p className="mt-4 whitespace-pre-wrap">{inv.notes}</p> : null}
      {bankDetails ? <p className="mt-6 whitespace-pre-wrap text-xs"><strong>Bank details</strong><br />{bankDetails}</p> : null}
      {inv.payment_link ? <p className="mt-2 text-xs">Pay online: {inv.payment_link}</p> : null}
      <p className="mt-8 text-xs text-gray-600">
        {inv.kind === "proforma" ? "This is a proforma invoice, not a tax invoice. A tax invoice is issued once payment is received." : "Tax is not payable on reverse charge. This is a computer-generated invoice."}
      </p>
    </>
  );
}
