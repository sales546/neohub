import { daysInMonth, overlapDays, payroll } from "@/lib/admin/hr";

/** Rows for the payroll page and CSV. Needs hr.read (salaries come from employee_private). */
export async function payrollRows(supabase, month) {
  const start = `${month}-01`;
  const end = `${month}-${String(daysInMonth(month)).padStart(2, "0")}`;
  const [{ data: people }, { data: priv }, { data: leave }, { data: roster }, { data: att }] = await Promise.all([
    supabase.from("employees").select("id, name, job_title, joined_on, exited_on, vendor_id").is("vendor_id", null).order("name"),
    supabase.from("employee_private").select("employee_id, monthly_salary, bank_account, ifsc, pan"),
    supabase.from("leave_requests").select("employee_id, starts_on, ends_on, days, leave_types(is_paid)").eq("status", "approved").lte("starts_on", end).gte("ends_on", start),
    supabase.from("roster_assignments").select("employee_id, day").gte("day", start).lte("day", end),
    supabase.from("attendance").select("employee_id, day").gte("day", start).lte("day", end),
  ]);
  const p = Object.fromEntries((priv || []).map((x) => [x.employee_id, x]));
  const present = new Set((att || []).map((a) => `${a.employee_id}|${a.day}`));
  return (people || [])
    .filter((e) => (!e.joined_on || e.joined_on <= end) && (!e.exited_on || e.exited_on >= start))
    .map((e) => {
      const mine = (leave || []).filter((l) => l.employee_id === e.id);
      const onLeave = (day) => mine.some((l) => l.starts_on <= day && l.ends_on >= day);
      // Half-day leave counts as its recorded 0.5; multi-day leave by days inside the month.
      const span = (l) => (Number(l.days) < 1 ? Number(l.days) : overlapDays(month, l.starts_on, l.ends_on));
      const unpaid = mine.filter((l) => !l.leave_types?.is_paid).reduce((s, l) => s + span(l), 0);
      const absent = (roster || []).filter((r) => r.employee_id === e.id && !present.has(`${e.id}|${r.day}`) && !onLeave(r.day)).length;
      const salary = Number(p[e.id]?.monthly_salary || 0);
      return { ...e, salary, unpaid, absent, ...payroll({ salary, month, unpaidLeaveDays: unpaid, absentRosteredDays: absent }), bank: p[e.id] };
    });
}
