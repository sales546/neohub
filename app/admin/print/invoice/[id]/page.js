import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { getSettings } from "@/lib/admin/settings";
import { INVOICE_SELECT } from "@/lib/admin/invoices";
import InvoiceDocument from "@/components/admin/InvoiceDocument";
import PrintSheet from "@/components/admin/PrintSheet";

export default async function PrintInvoice({ params }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase } = await requirePermission("billing.read");
  const [{ data: inv }, { data: lines }, settings] = await Promise.all([
    supabase.from("invoices").select(INVOICE_SELECT).eq("id", id).maybeSingle(),
    supabase.from("invoice_lines").select("*").eq("invoice_id", id).order("position"),
    getSettings(supabase, "billing"),
  ]);
  if (!inv) notFound();
  return <PrintSheet><InvoiceDocument inv={inv} lines={lines || []} bankDetails={settings.bank_details} /></PrintSheet>;
}
