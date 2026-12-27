import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { fmtTime, todayISTDate } from "@/lib/admin/time";
import { addDays } from "@/lib/billing";
import { addVisitor, visitorIn, visitorOut } from "./actions";
import { centreOptions, Field, Notices, PickSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/rich-table";
import { SubmitButton } from "@/components/ui/form-fields";
import InkStrokeCheckbox from "@/components/ui/ink-stroke-checkbox";
import FilterForm from "@/components/admin/FilterForm";

export default async function VisitorsPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("visitors.manage");
  const { centres } = await scopedCentres(supabase);
  const centre = centres.find((c) => c.id === sp.centre) || centres[0];
  const day = todayISTDate();
  const [{ data: rows }, { data: companies }] = centre ? await Promise.all([
    // Today's expected or arrived visitors, plus anyone still inside.
    supabase.from("visitors").select("*, companies(legal_name)").eq("centre_id", centre.id)
      .or(`and(expected_at.gte.${day}T00:00:00+05:30,expected_at.lt.${addDays(day, 1)}T00:00:00+05:30),and(checked_in_at.not.is.null,checked_out_at.is.null)`)
      .order("expected_at"),
    supabase.from("companies").select("id, legal_name").eq("centre_id", centre.id).neq("status", "exited").order("legal_name"),
  ]) : [{ data: [] }, { data: [] }];
  const Hidden = <input type="hidden" name="centre_id" value={centre?.id || ""} />;
  return (
    <>
      <PageHeader title="Visitors & deliveries" description="Today's guests and parcels. Hosts get an email when their guest or delivery arrives." />
      <Notices sp={sp} />
      <FilterForm><PickSelect id="centre" name="centre" options={centreOptions(centres)} defaultValue={centre?.id} label="Centre" className="w-full sm:w-64" /></FilterForm>
      <Card>
        <CardContent>
          {(rows || []).length ? (
            <Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>For</TableHead><TableHead>Pass</TableHead><TableHead>Expected</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>
                {rows.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-medium">{v.name}{v.kind === "delivery" ? <Badge variant="outline" className="ml-2">delivery</Badge> : null}<div className="text-xs text-muted-foreground">{v.phone}</div></TableCell>
                    <TableCell>{v.companies?.legal_name || "—"}<div className="text-xs text-muted-foreground">{v.host_name}</div></TableCell>
                    <TableCell className="font-mono">{v.pass_code}</TableCell>
                    <TableCell sort={v.expected_at || ""}>{v.expected_at ? fmtTime(v.expected_at) : "—"}</TableCell>
                    <TableCell>{v.checked_out_at ? `Left ${fmtTime(v.checked_out_at)}` : v.checked_in_at ? `In since ${fmtTime(v.checked_in_at)}` : "Expected"}</TableCell>
                    <TableCell className="text-right">
                      {!v.checked_in_at ? <form action={visitorIn}>{Hidden}<input type="hidden" name="id" value={v.id} /><SubmitButton size="sm">Check in</SubmitButton></form>
                        : !v.checked_out_at ? <form action={visitorOut}>{Hidden}<input type="hidden" name="id" value={v.id} /><SubmitButton size="sm" variant="outline">Check out</SubmitButton></form> : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <p className="py-8 text-center text-sm text-muted-foreground">No visitors yet today.</p>}
        </CardContent>
      </Card>
      {centre ? (
        <Card>
          <CardHeader><CardTitle>Walk-in or delivery</CardTitle></CardHeader>
          <CardContent>
            <form action={addVisitor} className="grid gap-3 md:grid-cols-4">
              {Hidden}
              <Field id="kind" label="Type"><PickSelect id="kind" name="kind" options={[["visitor", "Visitor"], ["delivery", "Delivery"]]} /></Field>
              <Field id="name" label="Name / courier"><Input id="name" name="name" required /></Field>
              <Field id="phone" label="Phone"><Input id="phone" name="phone" /></Field>
              <Field id="company_id" label="For client"><PickSelect id="company_id" name="company_id" options={(companies || []).map((c) => [c.id, c.legal_name])} blank="—" /></Field>
              <Field id="host_name" label="Host"><Input id="host_name" name="host_name" /></Field>
              <Field id="host_email" label="Host email"><Input id="host_email" name="host_email" type="email" /></Field>
              <Field id="notes" label="Notes"><Input id="notes" name="notes" /></Field>
              <div className="flex items-end gap-3"><InkStrokeCheckbox name="now" defaultChecked label="Arrived now" /><SubmitButton >Add</SubmitButton></div>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
