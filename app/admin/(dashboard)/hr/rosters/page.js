import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { addDays } from "@/lib/billing";
import { todayISTDate } from "@/lib/admin/time";
import { saveRosterWeek } from "../actions";
import { centreOptions, Notices, PickSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Link from "next/link";
import { DateField, SubmitButton } from "@/components/ui/form-fields";
import FilterForm from "@/components/admin/FilterForm";

const monday = (day) => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));

export default async function RostersPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase, can } = await requirePermission("hr.read");
  const { centres } = await scopedCentres(supabase);
  const centre = centres.find((c) => c.id === sp.centre) || centres[0];
  const week = monday(/^\d{4}-\d{2}-\d{2}$/.test(sp.week || "") ? sp.week : todayISTDate());
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const [{ data: people }, { data: shifts }, { data: roster }] = centre ? await Promise.all([
    supabase.from("employees").select("id, name").eq("centre_id", centre.id).eq("status", "active").order("name"),
    supabase.from("shifts").select("id, name, starts_at, ends_at").eq("centre_id", centre.id).order("starts_at"),
    supabase.from("roster_assignments").select("employee_id, day, shift_id").gte("day", days[0]).lte("day", days[6]),
  ]) : [{ data: [] }, { data: [] }, { data: [] }];
  const at = Object.fromEntries((roster || []).map((r) => [`${r.employee_id}|${r.day}`, r.shift_id]));
  const options = (shifts || []).map((s) => [s.id, `${s.name} ${s.starts_at.slice(0, 5)}`]);
  const edit = can("hr.roster.manage");
  const link = (w) => `/admin/hr/rosters?week=${w}&centre=${centre?.id || ""}`;
  return (
    <>
      <PageHeader title="Rosters" description="Who works which shift each day. Late check-ins are measured from the rostered shift." />
      <Notices sp={sp} />
      <FilterForm className="items-end">
        <PickSelect id="centre" name="centre" options={centreOptions(centres)} defaultValue={centre?.id} label="Centre" className="w-full sm:w-64" />
        <DateField name="week" defaultValue={week} required className="w-52" label="Week of" />
        <Button asChild variant="ghost"><Link href={link(addDays(week, -7))}>← Previous</Link></Button>
        <Button asChild variant="ghost"><Link href={link(addDays(week, 7))}>Next →</Link></Button>
      </FilterForm>
      {!options.length ? <p className="text-sm text-muted-foreground">No shifts at this centre yet. Add them under HR → Shifts.</p> : (
        <Card>
          <CardContent className="overflow-x-auto">
            <form action={saveRosterWeek} className="grid gap-4">
            <input type="hidden" name="week" value={week} /><input type="hidden" name="centre" value={centre.id} />
            <Table>
              <TableHeader><TableRow><TableHead>Employee</TableHead>{days.map((d) => <TableHead key={d} className="text-xs">{new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric" })}</TableHead>)}</TableRow></TableHeader>
              <TableBody>
                {(people || []).map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}<input type="hidden" name="employee_id" value={p.id} /></TableCell>
                    {days.map((d, i) => (
                      <TableCell key={d}>
                        <PickSelect id={`${p.id}-${i}`} name={`${p.id}|${i}`} options={options} blank="Off" defaultValue={at[`${p.id}|${d}`]} size="sm" label={`${p.name} ${d}`} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {edit ? <SubmitButton className="justify-self-start">Save week</SubmitButton> : null}
            </form>
          </CardContent>
        </Card>
      )}
    </>
  );
}
