import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { fmtTime, todayISTDate } from "@/lib/admin/time";
import { markAttendance } from "../actions";
import { Field, Notices, PickSelect, Stat, StatGrid } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/rich-table";
import { DateField, SubmitButton } from "@/components/ui/form-fields";
import FilterForm from "@/components/admin/FilterForm";

export default async function AttendancePage({ searchParams }) {
  const sp = await searchParams;
  const day = /^\d{4}-\d{2}-\d{2}$/.test(sp.day || "") ? sp.day : todayISTDate();
  const { supabase, can } = await requirePermission("hr.read");
  const { byId } = await scopedCentres(supabase);
  const [{ data: people }, { data: att }, { data: roster }, { data: leave }] = await Promise.all([
    supabase.from("employees").select("id, name, centre_id").eq("status", "active").order("name"),
    supabase.from("attendance").select("*").eq("day", day),
    supabase.from("roster_assignments").select("employee_id, shifts(name, starts_at)").eq("day", day),
    supabase.from("leave_requests").select("employee_id, leave_types(name)").eq("status", "approved").lte("starts_on", day).gte("ends_on", day),
  ]);
  const a = Object.fromEntries((att || []).map((x) => [x.employee_id, x]));
  const r = Object.fromEntries((roster || []).map((x) => [x.employee_id, x.shifts]));
  const l = Object.fromEntries((leave || []).map((x) => [x.employee_id, x.leave_types?.name]));
  const rostered = (people || []).filter((p) => r[p.id]);
  return (
    <>
      <PageHeader title="Attendance" description="Check-ins for the day against the roster and approved leave." />
      <Notices sp={sp} />
      <FilterForm><DateField name="day" defaultValue={day} required className="w-52" label="Day" /></FilterForm>
      <StatGrid>
        <Stat label="Present" value={(att || []).length} />
        <Stat label="Late" value={(att || []).filter((x) => x.is_late).length} />
        <Stat label="On leave" value={(leave || []).length} />
        <Stat label="Rostered, not in" value={rostered.filter((p) => !a[p.id] && !l[p.id]).length} />
      </StatGrid>
      <Card>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Employee</TableHead><TableHead>Centre</TableHead><TableHead>Shift</TableHead><TableHead>In</TableHead><TableHead>Out</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {(people || []).map((p) => {
                const x = a[p.id];
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell>{byId[p.centre_id]?.name || "Head office"}</TableCell>
                    <TableCell>{r[p.id] ? `${r[p.id].name} (${r[p.id].starts_at.slice(0, 5)})` : "—"}</TableCell>
                    <TableCell>{x ? fmtTime(x.check_in) : "—"}</TableCell>
                    <TableCell>{x?.check_out ? fmtTime(x.check_out) : "—"}</TableCell>
                    <TableCell>{x ? <Badge variant={x.is_late ? "secondary" : "outline"}>{x.is_late ? "late" : "present"}{x.method === "manual" ? " · manual" : x.method === "geo" ? " · geo" : ""}</Badge> : l[p.id] ? <Badge variant="outline">{l[p.id]}</Badge> : r[p.id] ? <Badge variant="destructive">absent</Badge> : "—"}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {can("hr.manage") ? (
        <Card>
          <CardHeader><CardTitle>Fix a missed check-in</CardTitle></CardHeader>
          <CardContent>
            <form action={markAttendance} className="grid gap-3 md:grid-cols-6">
              <input type="hidden" name="day" value={day} />
              <Field id="employee_id" label="Employee" className="md:col-span-2"><PickSelect id="employee_id" name="employee_id" options={(people || []).map((p) => [p.id, p.name])} /></Field>
              <Field id="check_in" label="In (IST)"><Input id="check_in" name="check_in" type="time" required /></Field>
              <Field id="check_out" label="Out"><Input id="check_out" name="check_out" type="time" /></Field>
              <Field id="note" label="Reason"><Input id="note" name="note" /></Field>
              <SubmitButton className="self-end">Save</SubmitButton>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
