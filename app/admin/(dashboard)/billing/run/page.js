import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { thisMonthIST } from "@/lib/admin/time";
import { contractLines, inr, monthPeriod } from "@/lib/billing";
import { getSettings } from "@/lib/admin/settings";
import { runBilling } from "../actions";
import { Field, Notices, MonthSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SubmitButton } from "@/components/ui/form-fields";
import FilterForm from "@/components/admin/FilterForm";

export default async function BillingRunPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("billing.manage");
  const month = /^\d{4}-\d{2}$/.test(sp.month || "") ? sp.month : thisMonthIST();
  const { ids, byId } = await scopedCentres(supabase);
  const p = monthPeriod(month);
  const [{ data: contracts }, { sac }, { data: existing }] = await Promise.all([
    supabase.from("contracts").select("*, companies(legal_name)").in("status", ["active", "notice"]).in("centre_id", ids).lte("starts_on", p.end).or(`ends_on.is.null,ends_on.gte.${p.start}`),
    getSettings(supabase, "billing"),
    supabase.from("invoices").select("contract_id").eq("kind", "tax").neq("status", "cancelled").gte("period_start", p.start).lte("period_start", p.end),
  ]);
  const done = new Set((existing || []).map((e) => e.contract_id));
  const preview = (contracts || []).map((k) => ({ k, amount: contractLines(k, month, sac).reduce((s, l) => s + (l.amount || 0), 0) }));

  return (
    <>
      <PageHeader title="Monthly billing run" description="Creates draft GST invoices for every active contract in your view. Nothing is sent until finance issues them." />
      <Notices sp={sp} />
      <Card>
        <CardHeader><CardTitle>Preview for {month}</CardTitle><CardDescription>Prorated for mid-month joins and exits; yearly escalation applied. Last month’s paid room bookings are added.</CardDescription></CardHeader>
        <CardContent className="grid gap-6">
          <FilterForm submit="Preview" className="items-end">
            <Field id="m" label="Month"><MonthSelect id="m" value={month} /></Field>
          </FilterForm>
          <Table>
            <TableHeader><TableRow><TableHead>Client</TableHead><TableHead>Centre</TableHead><TableHead className="text-right">Before GST</TableHead><TableHead>State</TableHead></TableRow></TableHeader>
            <TableBody>
              {preview.map(({ k, amount }) => (
                <TableRow key={k.id}>
                  <TableCell>{k.companies?.legal_name}</TableCell>
                  <TableCell>{byId[k.centre_id]?.name}</TableCell>
                  <TableCell className="text-right tabular-nums">{inr(amount)}</TableCell>
                  <TableCell className="text-muted-foreground">{done.has(k.id) ? "Already invoiced" : "Will be drafted"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <form action={runBilling}>
            <input type="hidden" name="month" value={month} />
            <SubmitButton disabled={!preview.length}>Create drafts for {month}</SubmitButton>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
