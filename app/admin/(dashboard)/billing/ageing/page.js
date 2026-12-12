import Link from "next/link";
import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { todayISTDate } from "@/lib/admin/time";
import { ageingBucket, balanceOf, inr } from "@/lib/billing";
import PageHeader from "@/components/admin/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const BUCKETS = ["current", "1-30", "31-60", "61-90", "90+"];

function Grid({ title, groups }) {
  const total = (b) => groups.reduce((s, g) => s + (g.b[b] || 0), 0);
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent>
        <Table>
          <TableHeader><TableRow><TableHead /> {BUCKETS.map((b) => <TableHead key={b} className="text-right">{b === "current" ? "Not due" : `${b} days`}</TableHead>)}<TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
          <TableBody>
            {groups.map((g) => (
              <TableRow key={g.key}>
                <TableCell className="font-medium">{g.href ? <Link className="hover:text-primary" href={g.href}>{g.label}</Link> : g.label}</TableCell>
                {BUCKETS.map((b) => <TableCell key={b} className="text-right tabular-nums">{g.b[b] ? inr(g.b[b]) : "—"}</TableCell>)}
                <TableCell className="text-right font-medium tabular-nums">{inr(Object.values(g.b).reduce((s, v) => s + v, 0))}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter><TableRow><TableCell>Total</TableCell>{BUCKETS.map((b) => <TableCell key={b} className="text-right">{inr(total(b))}</TableCell>)}<TableCell className="text-right">{inr(BUCKETS.reduce((s, b) => s + total(b), 0))}</TableCell></TableRow></TableFooter>
        </Table>
      </CardContent>
    </Card>
  );
}

export default async function AgeingPage() {
  const { supabase } = await requirePermission("billing.read");
  const { ids, byId, cities } = await scopedCentres(supabase);
  const { data } = await supabase.from("invoices").select("id, centre_id, company_id, due_date, total, amount_paid, tds_amount, credited_amount, companies(legal_name)")
    .eq("kind", "tax").in("status", ["issued", "partially_paid"]).in("centre_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const today = todayISTDate();
  const group = (keyOf, labelOf, hrefOf) => {
    const map = new Map();
    for (const i of data || []) {
      const key = keyOf(i);
      const g = map.get(key) || { key, label: labelOf(i), href: hrefOf?.(i), b: {} };
      const bucket = ageingBucket(i.due_date, today);
      g.b[bucket] = (g.b[bucket] || 0) + balanceOf(i);
      map.set(key, g);
    }
    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
  };
  const cityName = Object.fromEntries(cities.map((c) => [c.id, c.name]));
  return (
    <>
      <PageHeader title="Ageing" description="Unpaid balances by how long they are past due." />
      <Grid title="By city" groups={group((i) => byId[i.centre_id]?.city_id, (i) => cityName[byId[i.centre_id]?.city_id] || "—")} />
      <Grid title="By centre" groups={group((i) => i.centre_id, (i) => byId[i.centre_id]?.name || "—")} />
      <Grid title="By client" groups={group((i) => i.company_id, (i) => i.companies?.legal_name || "—", (i) => `/admin/companies/${i.company_id}?tab=money`)} />
    </>
  );
}
