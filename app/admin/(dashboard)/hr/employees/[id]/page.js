import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { fmtDate, fmtTime, thisMonthIST } from "@/lib/admin/time";
import { inr } from "@/lib/billing";
import { savePrivate, updateEmployee } from "../../actions";
import EmployeeFields from "../../EmployeeFields";
import { Field, Notices } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DateField, SubmitButton } from "@/components/ui/form-fields";

export default async function EmployeePage({ params, searchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, can } = await requirePermission("hr.read");
  const { centres } = await scopedCentres(supabase);
  const month = thisMonthIST();
  const [{ data: e }, { data: priv }, { data: people }, { data: vendors }, { data: att }, { data: leave }] = await Promise.all([
    supabase.from("employees").select("*").eq("id", id).maybeSingle(),
    supabase.from("employee_private").select("*").eq("employee_id", id).maybeSingle(),
    supabase.from("employees").select("id, name").eq("status", "active").order("name"),
    supabase.from("vendors").select("id, name").order("name"),
    supabase.from("attendance").select("*").eq("employee_id", id).gte("day", `${month}-01`).order("day", { ascending: false }),
    supabase.from("leave_requests").select("*, leave_types(name)").eq("employee_id", id).order("starts_on", { ascending: false }).limit(10),
  ]);
  if (!e) notFound();
  const manage = can("hr.manage");
  return (
    <>
      <PageHeader title={e.name} description={`${e.job_title || "Employee"}${e.status === "exited" ? ` · exited ${fmtDate(e.exited_on)}` : ""}`} />
      <Notices sp={sp} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Profile</CardTitle><CardDescription>{e.user_id ? "Linked to a staff login." : "No staff login linked: they can't check in or apply for leave yet."}</CardDescription></CardHeader>
          <CardContent>
            <form action={updateEmployee} className="grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="id" value={id} />
              <fieldset disabled={!manage} className="contents">
                <EmployeeFields e={e} centres={centres} people={people || []} vendors={vendors || []} />
                <Field id="exited_on" label="Exit date"><DateField id="exited_on" name="exited_on" defaultValue={e.exited_on || ""} /></Field>
              </fieldset>
              {manage ? <SubmitButton className="sm:col-span-2 sm:justify-self-start">Save</SubmitButton> : null}
            </form>
          </CardContent>
        </Card>
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader><CardTitle>Pay & identity</CardTitle><CardDescription>HR only. Never shown to the employee&apos;s manager.</CardDescription></CardHeader>
            <CardContent>
              <form action={savePrivate} className="grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="employee_id" value={id} />
                <fieldset disabled={!manage} className="contents">
                  <Field id="monthly_salary" label="Monthly salary (₹)" hint={priv?.monthly_salary ? inr(priv.monthly_salary) : undefined}><Input id="monthly_salary" name="monthly_salary" type="number" min={0} step="1" defaultValue={priv?.monthly_salary ?? ""} /></Field>
                  <Field id="bank_account" label="Bank account"><Input id="bank_account" name="bank_account" defaultValue={priv?.bank_account || ""} /></Field>
                  <Field id="ifsc" label="IFSC"><Input id="ifsc" name="ifsc" defaultValue={priv?.ifsc || ""} /></Field>
                  <Field id="pan" label="PAN"><Input id="pan" name="pan" defaultValue={priv?.pan || ""} /></Field>
                  <Field id="aadhaar_last4" label="Aadhaar (last 4 only)"><Input id="aadhaar_last4" name="aadhaar_last4" maxLength={4} inputMode="numeric" defaultValue={priv?.aadhaar_last4 || ""} /></Field>
                </fieldset>
                {manage ? <SubmitButton className="sm:col-span-2 sm:justify-self-start">Save private details</SubmitButton> : null}
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>This month</CardTitle></CardHeader>
            <CardContent className="grid gap-1 text-sm">
              {(att || []).length ? att.map((a) => <p key={a.id} className="flex justify-between"><span>{fmtDate(a.day)}{a.is_late ? " · late" : ""}{a.method === "manual" ? " · manual" : ""}</span><span>{fmtTime(a.check_in)} – {a.check_out ? fmtTime(a.check_out) : "…"}</span></p>) : <p className="text-muted-foreground">No attendance yet.</p>}
              <p className="mt-3 font-medium">Recent leave</p>
              {(leave || []).map((l) => <p key={l.id} className="flex justify-between"><span>{l.leave_types?.name} · {fmtDate(l.starts_on)} ({Number(l.days)}d)</span><span className="capitalize">{l.status}</span></p>)}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
