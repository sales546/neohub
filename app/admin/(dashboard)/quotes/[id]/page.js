import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { quoteTotals } from "@/lib/admin/quotes";
import { getSettings } from "@/lib/admin/settings";
import { KIND_LABELS } from "@/lib/admin/inventory";
import { inr } from "@/lib/billing";
import { addQuoteItem, moveQuote, removeQuoteItem, saveQuoteTerms } from "../actions";
import { Field, Notices, PickSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmSubmit } from "@/components/ui/form-fields";
import { DateField, SubmitButton } from "@/components/ui/form-fields";

function Step({ id, to, children, variant = "default" }) {
  return (
    <form action={moveQuote}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="to" value={to} />
      <SubmitButton variant={variant}>{children}</SubmitButton>
    </form>
  );
}

export default async function QuotePage({ params, searchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, can } = await requirePermission("crm.quote.manage");
  const { data: q } = await supabase.from("quotes").select("*, centres(name)").eq("id", id).maybeSingle();
  if (!q) notFound();
  const [{ data: units }, settings] = await Promise.all([
    supabase.from("inventory_units").select("id, code, kind, seats, monthly_rate").eq("centre_id", q.centre_id).in("kind", ["desk", "cabin", "virtual_office"]).order("code"),
    getSettings(supabase, "billing"),
  ]);
  const t = quoteTotals(q.items, q.discount_pct, settings.gst_rate);
  const editable = ["draft", "pending_approval"].includes(q.status);

  return (
    <>
      <PageHeader
        title={`Quote · ${q.client_name}`}
        description={`${q.centres?.name} · valid until ${q.valid_until || "—"}`}
        actions={
          <>
            <StatusBadge status={q.status}>{q.status.replace("_", " ")}</StatusBadge>
            <Button asChild variant="outline"><Link href={`/admin/print/quote/${q.id}`} target="_blank">Print / PDF</Link></Button>
            {q.status === "draft" ? <Step id={id} to="submit">{Number(q.discount_pct) > settings.discount_approval_pct ? "Send for approval" : "Approve"}</Step> : null}
            {q.status === "pending_approval" && can("crm.discount.approve") ? <Step id={id} to="approve">Approve discount</Step> : null}
            {q.status === "approved" ? <Step id={id} to="sent">Mark sent</Step> : null}
            {["approved", "sent"].includes(q.status) ? <><Step id={id} to="accepted" variant="outline">Accepted</Step><Step id={id} to="rejected" variant="ghost">Rejected</Step></> : null}
            {q.status === "accepted" && can("contracts.manage") ? <Button asChild><Link href={`/admin/contracts/new?quote=${q.id}`}>Create contract</Link></Button> : null}
          </>
        }
      />
      <Notices sp={sp} />
      {q.status === "pending_approval" ? (
        <p className="text-sm text-muted-foreground">Discount is above {settings.discount_approval_pct}%; a city manager or owner must approve before it can be sent.</p>
      ) : null}

      <Card>
        <CardHeader><CardTitle>Items (monthly)</CardTitle></CardHeader>
        <CardContent className="grid gap-6">
          <Table>
            <TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Seats</TableHead><TableHead className="text-right">Monthly</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {q.items.map((item, i) => (
                <TableRow key={i}>
                  <TableCell className="capitalize">{item.description}</TableCell>
                  <TableCell>{item.seats}</TableCell>
                  <TableCell className="text-right tabular-nums">{inr(item.rate)}</TableCell>
                  <TableCell className="text-right">
                    {editable ? (
                      <form action={removeQuoteItem}>
                        <input type="hidden" name="id" value={id} /><input type="hidden" name="index" value={i} />
                        <ConfirmSubmit variant="ghost" size="sm" className="text-destructive" title={`Remove ${item.description}?`} description="The item is taken off this quote." confirmLabel="Remove item">Remove</ConfirmSubmit>
                      </form>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow><TableCell colSpan={2}>Subtotal</TableCell><TableCell className="text-right">{inr(t.subtotal)}</TableCell><TableCell /></TableRow>
              <TableRow><TableCell colSpan={2}>Discount ({Number(q.discount_pct)}%)</TableCell><TableCell className="text-right">− {inr(t.discount)}</TableCell><TableCell /></TableRow>
              <TableRow><TableCell colSpan={2}>GST ({settings.gst_rate}%)</TableCell><TableCell className="text-right">{inr(t.gst)}</TableCell><TableCell /></TableRow>
              <TableRow><TableCell colSpan={2} className="font-semibold">Monthly total</TableCell><TableCell className="text-right font-semibold">{inr(t.total)}</TableCell><TableCell /></TableRow>
            </TableFooter>
          </Table>
          {editable ? (
            <form action={addQuoteItem} className="grid gap-4 rounded-lg border p-4 md:grid-cols-5">
              <input type="hidden" name="id" value={id} />
              <Field id="unit" label="Unit"><PickSelect id="unit" name="unit_id" blank="Custom line" options={(units || []).map((u) => [u.id, `${u.code} · ${KIND_LABELS[u.kind]} · ${inr(u.monthly_rate)}`])} /></Field>
              <Field id="desc" label="Description (custom)"><Input id="desc" name="description" placeholder="Setup fee, parking…" /></Field>
              <Field id="seats" label="Seats"><Input id="seats" name="seats" type="number" min={1} defaultValue={1} /></Field>
              <Field id="rate" label="Monthly rate (₹)" hint="Blank uses the unit's rate."><Input id="rate" name="rate" type="number" min={0} /></Field>
              <SubmitButton className="self-end">Add item</SubmitButton>
            </form>
          ) : null}
        </CardContent>
      </Card>

      {editable ? (
        <Card>
          <CardHeader><CardTitle>Terms</CardTitle><CardDescription>Saving returns the quote to draft.</CardDescription></CardHeader>
          <CardContent>
            <form action={saveQuoteTerms} className="grid gap-4 md:grid-cols-3">
              <input type="hidden" name="id" value={id} />
              <Field id="disc" label="Discount %"><Input id="disc" name="discount_pct" type="number" min={0} max={100} step="0.5" defaultValue={q.discount_pct} /></Field>
              <Field id="valid" label="Valid until"><DateField id="valid" name="valid_until" defaultValue={q.valid_until || ""} /></Field>
              <Field id="notes" label="Notes on the quote" className="md:col-span-3"><Textarea id="notes" name="notes" rows={3} defaultValue={q.notes || ""} /></Field>
              <SubmitButton variant="outline" className="justify-self-start">Save terms</SubmitButton>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
