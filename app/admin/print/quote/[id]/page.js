import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { quoteTotals } from "@/lib/admin/quotes";
import { getSettings } from "@/lib/admin/settings";
import { fmtDate } from "@/lib/admin/time";
import { inr } from "@/lib/billing";
import PrintSheet from "@/components/admin/PrintSheet";

export default async function PrintQuote({ params }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase } = await requirePermission("crm.quote.manage");
  const { data: q } = await supabase.from("quotes").select("*, centres(name, address)").eq("id", id).maybeSingle();
  if (!q) notFound();
  const settings = await getSettings(supabase, "billing");
  const t = quoteTotals(q.items, q.discount_pct, settings.gst_rate);
  return (
    <PrintSheet>
      <header className="flex items-start justify-between border-b pb-4">
        <img src="/assets/logo_67f6779b.png" alt="NeoHub" className="h-8 w-auto" />
        <div className="text-right"><h1 className="text-xl font-semibold">Quotation</h1><p>{fmtDate(q.created_at)} · valid until {fmtDate(q.valid_until)}</p></div>
      </header>
      <p className="mt-4"><strong>For:</strong> {q.client_name}<br /><strong>Centre:</strong> {q.centres?.name}, {q.centres?.address}</p>
      <table className="mt-6 w-full border-collapse">
        <thead><tr className="border-b text-left"><th className="py-2">Item</th><th>Seats</th><th className="text-right">Monthly</th></tr></thead>
        <tbody>
          {q.items.map((i, n) => <tr key={n} className="border-b"><td className="py-2 capitalize">{i.description}</td><td>{i.seats}</td><td className="text-right">{inr(i.rate)}</td></tr>)}
        </tbody>
        <tfoot>
          <tr><td colSpan={2} className="pt-3">Subtotal</td><td className="text-right">{inr(t.subtotal)}</td></tr>
          {t.discount ? <tr><td colSpan={2}>Discount ({Number(q.discount_pct)}%)</td><td className="text-right">− {inr(t.discount)}</td></tr> : null}
          <tr><td colSpan={2}>GST @ {settings.gst_rate}%</td><td className="text-right">{inr(t.gst)}</td></tr>
          <tr className="font-semibold"><td colSpan={2}>Monthly total</td><td className="text-right">{inr(t.total)}</td></tr>
        </tfoot>
      </table>
      {q.notes ? <p className="mt-6 whitespace-pre-wrap">{q.notes}</p> : null}
      <p className="mt-8 text-xs text-gray-600">Prices are per month. A refundable security deposit and lock-in apply as per the agreement. This is not a tax invoice.</p>
    </PrintSheet>
  );
}
