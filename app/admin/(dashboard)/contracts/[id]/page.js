import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { planLabel } from "@/lib/admin/contracts";
import { KIND_LABELS } from "@/lib/admin/inventory";
import { fmtDate, todayISTDate } from "@/lib/admin/time";
import { balanceOf, inr } from "@/lib/billing";
import {
  activateContract, allocateToContract, createProforma, endContract, giveNotice, recordDeposit, renewContract, updateContract,
} from "../actions";
import ContractFields from "../ContractFields";
import { Field, Notices, PickSelect, Stat, StatGrid } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { ConfirmSubmit } from "@/components/ui/form-fields";
import { DateField, SubmitButton } from "@/components/ui/form-fields";

const Hidden = ({ id }) => <input type="hidden" name="id" value={id} />;

export default async function ContractPage({ params, searchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, can } = await requirePermission("contracts.read");
  const { data: k } = await supabase.from("contracts").select("*, companies(id, legal_name), centres(name)").eq("id", id).maybeSingle();
  if (!k) notFound();
  const [{ data: allocations }, { data: units }, { data: invoices }] = await Promise.all([
    supabase.from("inventory_allocations").select("id, seats, starts_on, ends_on, status, inventory_units(code, kind)").eq("contract_id", id).order("starts_on"),
    supabase.from("inventory_units").select("id, code, kind, seats").eq("centre_id", k.centre_id).in("kind", ["desk", "cabin", "virtual_office"]).eq("status", "available").order("code"),
    supabase.from("invoices").select("id, kind, number, issue_date, total, amount_paid, tds_amount, credited_amount, status").eq("contract_id", id).order("issue_date", { ascending: false }),
  ]);
  const manage = can("contracts.manage");
  const running = ["active", "notice"].includes(k.status);
  const today = todayISTDate();

  return (
    <>
      <PageHeader
        title={`${k.companies?.legal_name} · ${planLabel(k.plan)}`}
        description={`${k.centres?.name} · ${k.seats} seat${k.seats === 1 ? "" : "s"} · ${fmtDate(k.starts_on)} → ${k.ends_on ? fmtDate(k.ends_on) : "open-ended"}`}
        actions={
          <>
            <StatusBadge status={k.status} />
            <Button asChild variant="outline"><Link href={`/admin/companies/${k.company_id}`}>Client</Link></Button>
            <Button asChild variant="outline"><Link href={`/admin/print/agreement/${id}`} target="_blank">Agreement PDF</Link></Button>
            {manage && k.status === "draft" ? <form action={activateContract}><Hidden id={id} /><SubmitButton >Activate</SubmitButton></form> : null}
            {manage && k.ends_on && k.status !== "draft" ? <form action={renewContract}><Hidden id={id} /><SubmitButton variant="outline">Renew</SubmitButton></form> : null}
          </>
        }
      />
      <Notices sp={sp} />
      <StatGrid>
        <Stat label="Monthly rate" money={k.monthly_rate} hint={`+${Number(k.escalation_pct)}% each year`} />
        <Stat label="Lock-in / notice" value={`${k.lock_in_months} mo / ${k.notice_days} d`} />
        <Stat label="Deposit" money={k.deposit_amount} hint={k.deposit_received_on ? `Received ${fmtDate(k.deposit_received_on)}${k.deposit_refunded_on ? ` · refunded ${inr(k.deposit_refunded_amount)}` : ""}` : "Not received yet"} />
        <Stat label="Meeting credits" value={`${k.monthly_credits_hours} h / month`} />
      </StatGrid>

      {k.status === "draft" && manage ? (
        <Card>
          <CardHeader><CardTitle>Terms</CardTitle><CardDescription>Editable until the contract is activated.</CardDescription></CardHeader>
          <CardContent>
            <form action={updateContract} className="grid gap-4 md:grid-cols-3">
              <Hidden id={id} />
              <ContractFields k={k} />
              <SubmitButton className="justify-self-start">Save</SubmitButton>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Units</CardTitle><CardDescription>Allocated units count towards occupancy.</CardDescription></CardHeader>
          <CardContent className="grid gap-4">
            {(allocations || []).map((a) => (
              <div key={a.id} className="flex items-center justify-between text-sm">
                <span>{a.inventory_units?.code} · {KIND_LABELS[a.inventory_units?.kind]} · {a.seats} seats</span>
                <span className="flex items-center gap-2">{fmtDate(a.starts_on)} → {a.ends_on ? fmtDate(a.ends_on) : "open"} <StatusBadge status={a.status} /></span>
              </div>
            ))}
            {!allocations?.length ? <p className="text-sm text-muted-foreground">No units allocated yet.</p> : null}
            {can("inventory.allocation.manage") && k.status !== "ended" && units?.length ? (
              <form action={allocateToContract} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-3">
                <Hidden id={id} />
                <Field id="unit" label="Unit"><PickSelect id="unit" name="unit_id" options={units.map((u) => [u.id, `${u.code} · ${KIND_LABELS[u.kind]} (${u.seats})`])} /></Field>
                <Field id="seats" label="Seats"><Input id="seats" name="seats" type="number" min={1} defaultValue={k.seats} /></Field>
                <SubmitButton className="self-end">Allocate</SubmitButton>
              </form>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Money</CardTitle></CardHeader>
          <CardContent className="grid gap-4">
            {(invoices || []).map((i) => (
              <Link key={i.id} href={`/admin/billing/${i.id}`} className="flex items-center justify-between text-sm hover:text-primary">
                <span>{i.number || `Draft ${i.kind}`} · {fmtDate(i.issue_date)}</span>
                <span className="flex items-center gap-2">{inr(i.total)} · due {inr(balanceOf(i))} <StatusBadge status={i.status}>{i.status.replace("_", " ")}</StatusBadge></span>
              </Link>
            ))}
            {can("billing.manage") && k.status !== "ended" ? (
              <form action={createProforma} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
                <Hidden id={id} />
                <Field id="setup" label="Setup fee (optional, ₹)"><Input id="setup" name="setup_fee" type="number" min={0} /></Field>
                <SubmitButton variant="outline" className="self-end">Create proforma (first month + deposit)</SubmitButton>
              </form>
            ) : null}
            {manage && !k.deposit_received_on && Number(k.deposit_amount) > 0 ? (
              <form action={recordDeposit} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
                <Hidden id={id} />
                <Field id="dep" label="Deposit received on"><DateField id="dep" name="deposit_received_on" defaultValue={today} /></Field>
                <SubmitButton variant="outline" className="self-end">Record deposit</SubmitButton>
              </form>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {manage && running ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {k.status === "active" ? (
            <Card>
              <CardHeader><CardTitle>Notice</CardTitle><CardDescription>Sets the end date to notice + {k.notice_days} days, or the end of the {k.lock_in_months}-month lock-in if later.</CardDescription></CardHeader>
              <CardContent>
                <form action={giveNotice} className="grid gap-3 sm:grid-cols-3">
                  <Hidden id={id} />
                  <Field id="ng" label="Notice given on"><DateField id="ng" name="notice_given_on" defaultValue={today} /></Field>
                  <Field id="er" label="Reason"><Input id="er" name="exit_reason" /></Field>
                  <SubmitButton variant="outline" className="self-end">Record notice</SubmitButton>
                </form>
              </CardContent>
            </Card>
          ) : null}
          <Card>
            <CardHeader><CardTitle>End contract</CardTitle><CardDescription>Releases the units and records the deposit refund for the closing statement.</CardDescription></CardHeader>
            <CardContent>
              <form action={endContract} className="grid gap-3 sm:grid-cols-2">
                <Hidden id={id} />
                <Field id="dd" label="Deposit deductions (₹)"><Input id="dd" name="deposit_deductions" type="number" min={0} defaultValue={0} /></Field>
                <ConfirmSubmit variant="destructive" className="self-end" title="End this contract?" description="The units become free and the deposit refund is recorded. This cannot be undone." confirmLabel="End contract">End contract</ConfirmSubmit>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {k.status === "ended" ? (
        <Card>
          <CardHeader><CardTitle>Closing statement</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableBody>
                <TableRow><TableCell>Deposit received</TableCell><TableCell className="text-right">{k.deposit_received_on ? inr(k.deposit_amount) : inr(0)}</TableCell></TableRow>
                <TableRow><TableCell>Deductions</TableCell><TableCell className="text-right">− {inr(k.deposit_deductions || 0)}</TableCell></TableRow>
                <TableRow><TableCell>Unpaid invoices</TableCell><TableCell className="text-right">{inr((invoices || []).filter((i) => ["issued", "partially_paid"].includes(i.status)).reduce((s, i) => s + balanceOf(i), 0))}</TableCell></TableRow>
                <TableRow><TableCell className="font-semibold">Deposit refunded</TableCell><TableCell className="text-right font-semibold">{inr(k.deposit_refunded_amount || 0)}</TableCell></TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
