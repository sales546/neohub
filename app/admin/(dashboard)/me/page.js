import { requireAdmin } from "@/lib/admin";
import { addDays } from "@/lib/billing";
import { fmtDate, fmtTime, todayISTDate } from "@/lib/admin/time";
import { applyLeave, cancelLeave, checkOut } from "../hr/actions";
import CheckIn from "./CheckIn";
import { Field, Notices, PickSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default async function MePage({ searchParams }) {
  const sp = await searchParams;
  const { supabase, user } = await requireAdmin();
  const today = todayISTDate();
  const { data: me } = await supabase.from("employees").select("id, name, centres(name)").eq("user_id", user.id).maybeSingle();
  if (!me) {
    return (<><PageHeader title="My day" /><p className="text-sm text-muted-foreground">HR hasn&apos;t linked an employee record to your login ({user.email}) yet.</p></>);
  }
  const [{ data: att }, { data: roster }, { data: leave }, { data: types }] = await Promise.all([
    supabase.from("attendance").select("*").eq("employee_id", me.id).eq("day", today).maybeSingle(),
    supabase.from("roster_assignments").select("day, shifts(name, starts_at, ends_at)").eq("employee_id", me.id).gte("day", today).lte("day", addDays(today, 6)).order("day"),
    supabase.from("leave_requests").select("*, leave_types(name)").eq("employee_id", me.id).order("starts_on", { ascending: false }).limit(10),
    supabase.from("leave_types").select("id, name").order("name"),
  ]);
  return (
    <>
      <PageHeader title={`Hi, ${me.name.split(" ")[0]}`} description={me.centres?.name || "Head office"} />
      <Notices sp={sp} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Today</CardTitle></CardHeader>
          <CardContent className="grid gap-3">
            {!att ? <CheckIn /> : (
              <>
                <p className="text-sm">Checked in at {fmtTime(att.check_in)}{att.is_late ? " (late)" : ""}{att.check_out ? `, out at ${fmtTime(att.check_out)}` : ""}.</p>
                {!att.check_out ? <form action={checkOut}><Button type="submit" variant="outline">Check out</Button></form> : null}
              </>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>My next 7 days</CardTitle></CardHeader>
          <CardContent className="grid gap-1 text-sm">
            {(roster || []).length ? roster.map((r) => <p key={r.day} className="flex justify-between"><span>{fmtDate(r.day)}</span><span>{r.shifts?.name} {r.shifts?.starts_at.slice(0, 5)}–{r.shifts?.ends_at.slice(0, 5)}</span></p>) : <p className="text-muted-foreground">No shifts rostered.</p>}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Leave</CardTitle></CardHeader>
          <CardContent className="grid gap-4">
            <form action={applyLeave} className="grid gap-3 md:grid-cols-6">
              <Field id="leave_type_id" label="Type"><PickSelect id="leave_type_id" name="leave_type_id" options={(types || []).map((t) => [t.id, t.name])} /></Field>
              <Field id="starts_on" label="From"><Input id="starts_on" name="starts_on" type="date" required defaultValue={today} /></Field>
              <Field id="ends_on" label="To"><Input id="ends_on" name="ends_on" type="date" required defaultValue={today} /></Field>
              <Field id="reason" label="Reason" className="md:col-span-2"><Input id="reason" name="reason" /></Field>
              <div className="flex items-end gap-3"><label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="half_day" className="size-4 accent-primary" /> Half day</label><Button type="submit">Apply</Button></div>
            </form>
            {(leave || []).map((l) => (
              <div key={l.id} className="flex items-center justify-between text-sm">
                <span>{l.leave_types?.name} · {fmtDate(l.starts_on)}{l.ends_on !== l.starts_on ? ` – ${fmtDate(l.ends_on)}` : ""} ({Number(l.days)}d)</span>
                <span className="flex items-center gap-2"><StatusBadge status={l.status}>{l.status}</StatusBadge>
                  {l.status === "pending" ? <form action={cancelLeave}><input type="hidden" name="id" value={l.id} /><Button type="submit" size="sm" variant="ghost">Cancel</Button></form> : null}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
