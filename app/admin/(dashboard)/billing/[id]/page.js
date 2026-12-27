import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { fmtDate, fmtDateTime, todayISTDate } from "@/lib/admin/time";
import { balanceOf, GST_STATES, inr } from "@/lib/billing";
import { razorpayReady } from "@/lib/razorpay";
import {
  addLine, cancelInvoice, convertProforma, emailInvoice, issueCreditNote, issueInvoice, makePaymentLink, recordPayment, removeLine, setDraftState,
} from "../actions";
import { Field, Notices, PickSelect, Stat, StatGrid } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ConfirmSubmit } from "@/components/ui/form-fields";
import { DateField, SubmitButton } from "@/components/ui/form-fields";
import InkStrokeCheckbox from "@/components/ui/ink-stroke-checkbox";

const Act = ({ action, id, children, variant = "outline", extra }) => (
  <form action={action}>
    <input type="hidden" name="id" value={id} />
    {extra ? <input type="hidden" name="to" value={extra} /> : null}
    <SubmitButton variant={variant}>{children}</SubmitButton>
  </form>
);

export default async function InvoicePage({ params, searchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, can } = await requirePermission("billing.read");
  const { data: inv } = await supabase.from("invoices").select("*, companies(id, legal_name, gstin, billing_email), centres(name)").eq("id", id).maybeSingle();
  if (!inv) notFound();
  const [{ data: lines }, { data: payments }, { data: credits }] = await Promise.all([
    supabase.from("invoice_lines").select("*").eq("invoice_id", id).order("position"),
    supabase.from("payments").select("*").eq("invoice_id", id).order("paid_on"),
    supabase.from("credit_notes").select("*").eq("invoice_id", id).order("issue_date"),
  ]);
  const draft = ["draft", "on_hold"].includes(inv.status);
  const open = ["issued", "partially_paid"].includes(inv.status);
  const balance = balanceOf(inv);

  return (
    <>
      <PageHeader
        title={inv.number || `Draft ${inv.kind === "proforma" ? "proforma" : "tax invoice"}`}
        description={`${inv.companies?.legal_name} · ${inv.centres?.name} · place of supply ${inv.place_of_supply} ${GST_STATES[inv.place_of_supply] || ""}`}
        actions={
          <>
            <StatusBadge status={inv.status}>{inv.status.replace("_", " ")}</StatusBadge>
            <Button asChild variant="outline"><Link href={`/admin/print/invoice/${id}`} target="_blank">Print / PDF</Link></Button>
            {draft && can("billing.approve") ? <Act action={issueInvoice} id={id} variant="default">Approve and issue</Act> : null}
            {inv.status === "draft" && can("billing.manage") ? <Act action={setDraftState} id={id} extra="hold">Hold</Act> : null}
            {inv.status === "on_hold" && can("billing.manage") ? <Act action={setDraftState} id={id} extra="draft">Release hold</Act> : null}
            {inv.status === "draft" && can("billing.manage") ? <Act action={setDraftState} id={id} extra="delete" variant="ghost">Delete draft</Act> : null}
            {inv.number ? <Act action={emailInvoice} id={id}>Email to client</Act> : null}
            {inv.number && open && can("billing.manage") && razorpayReady() ? <Act action={makePaymentLink} id={id}>{inv.payment_link ? "New payment link" : "Payment link"}</Act> : null}
            {inv.kind === "proforma" && inv.status === "paid" && !inv.converted_to && can("billing.approve") ? <Act action={convertProforma} id={id} variant="default">Convert to tax invoice</Act> : null}
            {inv.converted_to ? <Button asChild><Link href={`/admin/billing/${inv.converted_to}`}>Open tax invoice</Link></Button> : null}
            {inv.status === "issued" && can("billing.approve") ? <Act action={cancelInvoice} id={id} variant="ghost">Cancel</Act> : null}
          </>
        }
      />
      <Notices sp={sp} />
      {draft && !inv.gst_registration_id ? <p className="text-sm text-destructive">This centre has no GST registration linked. Link one on the centre’s page before issuing.</p> : null}
      <StatGrid>
        <Stat label="Total" money={inv.total} hint={`Issued ${fmtDate(inv.issue_date)} · due ${fmtDate(inv.due_date)}`} />
        <Stat label="Received" money={inv.amount_paid} />
        <Stat label="TDS + credit notes" money={Number(inv.tds_amount) + Number(inv.credited_amount)} />
        <Stat label="Balance" money={balance} hint={open && inv.due_date < todayISTDate() ? "Overdue" : undefined} />
      </StatGrid>
      {inv.payment_link ? <p className="text-sm">Payment link: <a className="text-primary" href={inv.payment_link} target="_blank" rel="noreferrer">{inv.payment_link}</a></p> : null}
      {inv.sent_at ? <p className="text-sm text-muted-foreground">Emailed {fmtDateTime(inv.sent_at)}</p> : null}

      <Card>
        <CardHeader><CardTitle>Lines</CardTitle>{inv.period_start ? <CardDescription>Period {fmtDate(inv.period_start)} – {fmtDate(inv.period_end)}</CardDescription> : null}</CardHeader>
        <CardContent className="grid gap-6">
          <Table>
            <TableHeader><TableRow><TableHead>Description</TableHead><TableHead>SAC</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Rate</TableHead><TableHead className="text-right">Amount</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {(lines || []).map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="whitespace-normal capitalize">{l.description}{l.taxable ? "" : " (no GST)"}</TableCell>
                  <TableCell>{l.sac || "—"}</TableCell>
                  <TableCell className="text-right">{Number(l.quantity)}</TableCell>
                  <TableCell className="text-right tabular-nums">{inr(l.rate)}</TableCell>
                  <TableCell className="text-right tabular-nums">{inr(l.amount)}</TableCell>
                  <TableCell className="text-right">
                    {draft && can("billing.manage") ? (
                      <form action={removeLine}><input type="hidden" name="invoice_id" value={id} /><input type="hidden" name="line_id" value={l.id} />
                        <ConfirmSubmit size="sm" variant="ghost" className="text-destructive" title={`Remove ${l.description}?`} description="The line is taken off this draft." confirmLabel="Remove line">Remove</ConfirmSubmit></form>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow><TableCell colSpan={4}>Taxable value</TableCell><TableCell className="text-right">{inr(inv.subtotal)}</TableCell><TableCell /></TableRow>
              {Number(inv.igst) ? <TableRow><TableCell colSpan={4}>IGST</TableCell><TableCell className="text-right">{inr(inv.igst)}</TableCell><TableCell /></TableRow>
                : <><TableRow><TableCell colSpan={4}>CGST</TableCell><TableCell className="text-right">{inr(inv.cgst)}</TableCell><TableCell /></TableRow>
                  <TableRow><TableCell colSpan={4}>SGST</TableCell><TableCell className="text-right">{inr(inv.sgst)}</TableCell><TableCell /></TableRow></>}
              {Number(inv.non_taxable) ? <TableRow><TableCell colSpan={4}>Not taxable</TableCell><TableCell className="text-right">{inr(inv.non_taxable)}</TableCell><TableCell /></TableRow> : null}
              <TableRow><TableCell colSpan={4}>Round off</TableCell><TableCell className="text-right">{inr(inv.round_off)}</TableCell><TableCell /></TableRow>
              <TableRow><TableCell colSpan={4} className="font-semibold">Total</TableCell><TableCell className="text-right font-semibold">{inr(inv.total)}</TableCell><TableCell /></TableRow>
            </TableFooter>
          </Table>
          {draft && can("billing.manage") ? (
            <form action={addLine} className="grid gap-3 rounded-lg border p-3 md:grid-cols-6">
              <input type="hidden" name="invoice_id" value={id} />
              <Field id="ld" label="Description" className="md:col-span-2"><Input id="ld" name="description" required /></Field>
              <Field id="lq" label="Qty"><Input id="lq" name="quantity" type="number" min={0} step="any" defaultValue={1} /></Field>
              <Field id="lr" label="Rate (₹)"><Input id="lr" name="rate" type="number" min={0} step="0.01" required /></Field>
              <InkStrokeCheckbox name="taxable" defaultChecked label="GST applies" className="self-end" />
              <SubmitButton className="self-end">Add line</SubmitButton>
            </form>
          ) : null}
        </CardContent>
      </Card>

      {inv.number ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Payments</CardTitle><CardDescription>Partial and TDS-short payments are fine; the balance updates itself.</CardDescription></CardHeader>
            <CardContent className="grid gap-4">
              {(payments || []).map((p) => (
                <div key={p.id} className="flex justify-between text-sm">
                  <span>{fmtDate(p.paid_on)} · {p.method}{p.reference ? ` · ${p.reference}` : ""}</span>
                  <span className="tabular-nums">{inr(p.amount)}{Number(p.tds_amount) ? ` + TDS ${inr(p.tds_amount)}` : ""}</span>
                </div>
              ))}
              {open && can("payments.manage") ? (
                <form action={recordPayment} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-3">
                  <input type="hidden" name="invoice_id" value={id} />
                  <Field id="pa" label="Received (₹)"><Input id="pa" name="amount" type="number" min={0} step="0.01" defaultValue={balance} /></Field>
                  <Field id="pt" label="TDS deducted (₹)"><Input id="pt" name="tds_amount" type="number" min={0} step="0.01" defaultValue={0} /></Field>
                  <Field id="pd" label="Date"><DateField id="pd" name="paid_on" defaultValue={todayISTDate()} /></Field>
                  <Field id="pm" label="Method"><PickSelect id="pm" name="method" options={[["bank", "Bank transfer"], ["upi", "UPI"], ["cheque", "Cheque"], ["cash", "Cash"], ["card", "Card"]]} /></Field>
                  <Field id="pr" label="Reference / UTR"><Input id="pr" name="reference" /></Field>
                  <SubmitButton className="self-end">Record payment</SubmitButton>
                </form>
              ) : null}
            </CardContent>
          </Card>
          {inv.kind === "tax" ? (
            <Card>
              <CardHeader><CardTitle>Credit notes</CardTitle><CardDescription>For downtime, discounts after issue or billing errors. GST is reversed at the same rate.</CardDescription></CardHeader>
              <CardContent className="grid gap-4">
                {(credits || []).map((c) => (
                  <div key={c.id} className="flex justify-between text-sm"><span>{c.number} · {fmtDate(c.issue_date)} · {c.reason}</span><span className="tabular-nums">{inr(c.total)}</span></div>
                ))}
                {inv.status !== "cancelled" && can("billing.approve") ? (
                  <form action={issueCreditNote} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-3">
                    <input type="hidden" name="invoice_id" value={id} />
                    <Field id="ct" label="Taxable amount (₹)"><Input id="ct" name="taxable" type="number" min={0} step="0.01" required /></Field>
                    <Field id="cr" label="Reason"><Input id="cr" name="reason" required /></Field>
                    <SubmitButton variant="outline" className="self-end">Issue credit note</SubmitButton>
                  </form>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
