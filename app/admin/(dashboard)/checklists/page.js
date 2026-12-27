import Link from "next/link";
import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { fmtTime, nowISTClock, todayISTDate } from "@/lib/admin/time";
import { addDays } from "@/lib/billing";
import { saveRun } from "./actions";
import { Notices } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/form-fields";
import InkStrokeCheckbox from "@/components/ui/ink-stroke-checkbox";

export default async function ChecklistsPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase, can } = await requirePermission("facilities.read");
  const { ids, byId } = await scopedCentres(supabase);
  const today = todayISTDate();
  // Weekly checklists are one run per week, keyed on its Monday.
  const monday = addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
  const [{ data: lists }, { data: runs }] = await Promise.all([
    supabase.from("checklists").select("*").eq("is_active", true).in("centre_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]).order("due_by"),
    supabase.from("checklist_runs").select("*").in("day", [today, monday]),
  ]);
  const runOf = (l) => (runs || []).find((r) => r.checklist_id === l.id && r.day === (l.frequency === "weekly" ? monday : today));
  const nowIST = nowISTClock();
  return (
    <>
      <PageHeader title="Today's checklists" description="Opening, cleaning and safety rounds for each centre."
        actions={can("facilities.manage") ? <Button asChild variant="outline"><Link href="/admin/checklists/setup">Set up checklists</Link></Button> : null} />
      <Notices sp={sp} />
      {!(lists || []).length ? <p className="text-sm text-muted-foreground">No checklists yet.</p> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {lists.map((l) => {
            const run = runOf(l);
            const day = l.frequency === "weekly" ? monday : today;
            const overdue = !run?.completed_at && l.frequency === "daily" && nowIST > l.due_by.slice(0, 5);
            return (
              <Card key={l.id}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">{l.name}
                    {run?.completed_at ? <Badge>done {fmtTime(run.completed_at)}</Badge> : overdue ? <Badge variant="destructive">overdue</Badge> : <Badge variant="outline">due {l.due_by.slice(0, 5)}</Badge>}
                  </CardTitle>
                  <CardDescription>{byId[l.centre_id]?.name} · {l.frequency}{l.needs_photo ? " · photo needed" : ""}</CardDescription>
                </CardHeader>
                <CardContent>
                  <form action={saveRun} className="grid gap-2">
                    <input type="hidden" name="checklist_id" value={l.id} /><input type="hidden" name="day" value={day} />
                    {l.items.map((item) => (
                      <InkStrokeCheckbox key={item} name="item" value={item} defaultChecked={run?.done_items?.includes(item)} label={item} />
                    ))}
                    {l.needs_photo ? (
                      <div className="flex items-center gap-3 text-sm">
                        <input type="file" name="photo" accept="image/*" capture="environment" aria-label="Photo" className="text-sm" />
                        {run?.photo_path ? <a className="text-primary" href={`/api/files?bucket=centre-files&path=${encodeURIComponent(run.photo_path)}`} target="_blank" rel="noreferrer">View photo</a> : null}
                      </div>
                    ) : null}
                    {can("checklists.run") ? <SubmitButton size="sm" className="justify-self-start">Save</SubmitButton> : null}
                  </form>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
