import { notFound } from "next/navigation";
import { getSettings } from "@/lib/admin/settings";
import { INVOICE_SELECT } from "@/lib/admin/invoices";
import { balanceOf, inr } from "@/lib/billing";
import { requirePortal } from "@/lib/portal";
import { createServiceClient } from "@/lib/supabase/service";
import InvoiceDocument from "@/components/admin/InvoiceDocument";
import PrintSheet from "@/components/admin/PrintSheet";
import { Button } from "@/components/ui/button";

export default async function PortalInvoice({ params }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase } = await requirePortal();
  // RLS limits this to the client's own issued invoices; supplier details come from the service client because clients can't read GST registrations.
  const { data: own } = await supabase.from("invoices").select("id").eq("id", id).maybeSingle();
  if (!own) notFound();
  const service = createServiceClient();
  const [{ data: inv }, { data: lines }, settings] = await Promise.all([
    service.from("invoices").select(INVOICE_SELECT).eq("id", id).maybeSingle(),
    supabase.from("invoice_lines").select("*").eq("invoice_id", id).order("position"),
    getSettings(service, "billing"),
  ]);
  const open = ["issued", "partially_paid"].includes(inv.status);
  return (
    <div className="-mx-4 -my-6">
      {open && inv.payment_link ? (
        <div className="mx-auto flex max-w-[210mm] items-center justify-between gap-4 px-4 pt-4 print:hidden">
          <span className="text-sm">Balance {inr(balanceOf(inv))}</span>
          <Button asChild><a href={inv.payment_link} target="_blank" rel="noreferrer">Pay online</a></Button>
        </div>
      ) : null}
      <PrintSheet><InvoiceDocument inv={inv} lines={lines || []} bankDetails={settings.bank_details} /></PrintSheet>
    </div>
  );
}
