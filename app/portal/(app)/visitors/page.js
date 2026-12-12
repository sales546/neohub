import { fmtDateTime, todayISTDate } from "@/lib/admin/time";
import { requirePortal } from "@/lib/portal";
import { preRegister } from "../actions";
import { Field, Notices, PickSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default async function PortalVisitors({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePortal();
  const today = todayISTDate();
  const { data } = await supabase.from("visitors").select("*").order("expected_at", { ascending: false }).limit(50);
  return (
    <>
      <PageHeader title="Visitors" description="Pre-register guests and deliveries. The front desk will be expecting them, and you'll get an email when they arrive." />
      <Notices sp={sp} />
      <Card>
        <CardHeader><CardTitle>Expecting someone?</CardTitle></CardHeader>
        <CardContent>
          <form action={preRegister} className="grid gap-3 md:grid-cols-4">
            <Field id="kind" label="Type"><PickSelect id="kind" name="kind" options={[["visitor", "Guest"], ["delivery", "Delivery"]]} /></Field>
            <Field id="name" label="Name / courier"><Input id="name" name="name" required /></Field>
            <Field id="phone" label="Phone"><Input id="phone" name="phone" /></Field>
            <Field id="day" label="Date"><Input id="day" name="day" type="date" min={today} defaultValue={today} required /></Field>
            <Field id="time" label="Time"><Input id="time" name="time" type="time" defaultValue="10:00" /></Field>
            <Field id="notes" label="Notes" className="md:col-span-2"><Input id="notes" name="notes" /></Field>
            <Button type="submit" className="self-end">Register</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="grid gap-2 pt-6 text-sm">
          {(data || []).length ? data.map((v) => (
            <div key={v.id} className="flex justify-between"><span>{v.name}{v.kind === "delivery" ? " (delivery)" : ""} · pass <span className="font-mono">{v.pass_code}</span></span><span className="text-muted-foreground">{v.checked_in_at ? `Arrived ${fmtDateTime(v.checked_in_at)}` : `Expected ${fmtDateTime(v.expected_at)}`}</span></div>
          )) : <p className="text-muted-foreground">No visitors yet.</p>}
        </CardContent>
      </Card>
    </>
  );
}
