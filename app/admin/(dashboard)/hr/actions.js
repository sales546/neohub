"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requirePermission } from "@/lib/admin";
import { back, friendly, isDate, isEmail, isId, num, optText, text } from "@/lib/admin/form";
import { distanceM } from "@/lib/admin/hr";
import { fromISTInput, todayISTDate } from "@/lib/admin/time";

const GEOFENCE_M = 300;
const LATE_GRACE_MIN = 15;

function employeeFields(fd) {
  const email = optText(fd, "email", 160);
  return {
    name: text(fd, "name", 120), email: email?.toLowerCase() || null, phone: optText(fd, "phone", 20), job_title: optText(fd, "job_title", 80),
    centre_id: isId(text(fd, "centre_id", 36)) ? text(fd, "centre_id", 36) : null,
    manager_id: isId(text(fd, "manager_id", 36)) ? text(fd, "manager_id", 36) : null,
    vendor_id: isId(text(fd, "vendor_id", 36)) ? text(fd, "vendor_id", 36) : null,
    joined_on: isDate(text(fd, "joined_on", 10)) ? text(fd, "joined_on", 10) : null,
  };
}

/** Links the employee to a staff login with the same email, so they can check in and apply for leave. */
async function linkLogin(supabase, email) {
  if (!email) return null;
  const { data } = await supabase.from("admin_users").select("user_id").ilike("email", email).maybeSingle();
  return data?.user_id || null;
}

export async function createEmployee(fd) {
  const { supabase } = await requirePermission("hr.manage");
  const row = employeeFields(fd);
  if (!row.name || (row.email && !isEmail(row.email))) back("/admin/hr/employees", "Name is required and the email must be valid.");
  const { data, error } = await supabase.from("employees").insert({ ...row, user_id: await linkLogin(supabase, row.email) }).select("id").single();
  if (error) back("/admin/hr/employees", friendly(error));
  redirect(`/admin/hr/employees/${data.id}`);
}

export async function updateEmployee(fd) {
  const { supabase } = await requirePermission("hr.manage");
  const id = text(fd, "id", 36);
  const row = employeeFields(fd);
  if (!row.name || (row.email && !isEmail(row.email))) back(`/admin/hr/employees/${id}`, "Name is required and the email must be valid.");
  const exited = isDate(text(fd, "exited_on", 10)) ? text(fd, "exited_on", 10) : null;
  const { error } = await supabase.from("employees").update({ ...row, exited_on: exited, status: exited ? "exited" : "active", user_id: await linkLogin(supabase, row.email) }).eq("id", id);
  revalidatePath(`/admin/hr/employees/${id}`);
  back(`/admin/hr/employees/${id}`, friendly(error), "Saved.");
}

export async function savePrivate(fd) {
  const { supabase } = await requirePermission("hr.manage");
  const id = text(fd, "employee_id", 36);
  const salary = num(fd, "monthly_salary");
  if (Number.isNaN(salary)) back(`/admin/hr/employees/${id}`, "Salary must be a positive number.");
  const up = (k, n) => optText(fd, k, n)?.toUpperCase() || null;
  const { error } = await supabase.from("employee_private").upsert({
    employee_id: id, monthly_salary: salary, bank_account: optText(fd, "bank_account", 30), ifsc: up("ifsc", 11), pan: up("pan", 10),
    aadhaar_last4: optText(fd, "aadhaar_last4", 4), updated_at: new Date().toISOString(),
  });
  revalidatePath(`/admin/hr/employees/${id}`);
  back(`/admin/hr/employees/${id}`, friendly(error), "Private details saved.");
}

/**
 * Self check-in. With a centre location set, the phone must be within 300 m.
 * shortcut: is_late is set here, not in the database, so a determined user could bypass it via the API; move to a trigger if it matters for pay.
 */
export async function checkIn(fd) {
  const { supabase, user } = await requireAdmin();
  const { data: me } = await supabase.from("employees").select("id, centre_id, centres(lat, lng)").eq("user_id", user.id).maybeSingle();
  if (!me) back("/admin/me", "HR hasn't linked an employee record to your login yet.");
  const lat = Number(fd.get("lat"));
  const lng = Number(fd.get("lng"));
  const site = me.centres;
  let method = "app";
  if (site?.lat != null && site?.lng != null) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) back("/admin/me", "Allow location access to check in.");
    const d = distanceM({ lat, lng }, { lat: Number(site.lat), lng: Number(site.lng) });
    if (d > GEOFENCE_M) back("/admin/me", `You're ${Math.round(d)} m from the centre. Check in when you arrive.`);
    method = "geo";
  }
  const day = todayISTDate();
  const { data: shift } = await supabase.from("roster_assignments").select("shifts(starts_at)").eq("employee_id", me.id).eq("day", day).maybeSingle();
  const start = shift?.shifts?.starts_at ? fromISTInput(`${day}T${shift.shifts.starts_at.slice(0, 5)}`) : null;
  const late = start ? Date.now() > new Date(start).getTime() + LATE_GRACE_MIN * 60000 : false;
  const { error } = await supabase.from("attendance").insert({ employee_id: me.id, centre_id: me.centre_id, day, method, is_late: late });
  revalidatePath("/admin/me");
  back("/admin/me", error?.code === "23505" ? "You've already checked in today." : friendly(error), late ? "Checked in (late)." : "Checked in.");
}

export async function checkOut() {
  const { supabase, user } = await requireAdmin();
  const { data: me } = await supabase.from("employees").select("id").eq("user_id", user.id).maybeSingle();
  if (!me) back("/admin/me", "No employee record linked to your login.");
  const { error } = await supabase.from("attendance").update({ check_out: new Date().toISOString() }).eq("employee_id", me.id).eq("day", todayISTDate()).is("check_out", null);
  revalidatePath("/admin/me");
  back("/admin/me", friendly(error), "Checked out.");
}

export async function applyLeave(fd) {
  const { supabase, user } = await requireAdmin();
  const { data: me } = await supabase.from("employees").select("id").eq("user_id", user.id).maybeSingle();
  if (!me) back("/admin/me", "No employee record linked to your login.");
  const from = text(fd, "starts_on", 10);
  const to = text(fd, "ends_on", 10);
  const half = fd.get("half_day") === "on";
  if (!isDate(from) || !isDate(to) || to < from || !isId(text(fd, "leave_type_id", 36))) back("/admin/me", "Pick a leave type and valid dates.");
  const days = half && from === to ? 0.5 : Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
  const { error } = await supabase.from("leave_requests").insert({ employee_id: me.id, leave_type_id: text(fd, "leave_type_id", 36), starts_on: from, ends_on: to, days, reason: optText(fd, "reason", 500) });
  revalidatePath("/admin/me");
  back("/admin/me", friendly(error), "Leave requested.");
}

export async function cancelLeave(fd) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("leave_requests").update({ status: "cancelled" }).eq("id", text(fd, "id", 36)).eq("status", "pending");
  revalidatePath("/admin/me");
  back("/admin/me", friendly(error));
}

export async function decideLeave(fd) {
  const { supabase, user } = await requireAdmin();
  const status = text(fd, "status", 10);
  if (!["approved", "rejected"].includes(status)) back("/admin/hr/leave", "Approve or reject.");
  const { data, error } = await supabase.from("leave_requests").update({ status, decided_by: user.id, decided_at: new Date().toISOString() }).eq("id", text(fd, "id", 36)).select("id");
  revalidatePath("/admin/hr/leave");
  back("/admin/hr/leave", error ? friendly(error) : data?.length ? null : "You can't decide this request.", `Leave ${status}.`);
}

/** Manual attendance (HR only): fixes a missed check-in. */
export async function markAttendance(fd) {
  const { supabase } = await requirePermission("hr.manage");
  const emp = text(fd, "employee_id", 36);
  const day = text(fd, "day", 10);
  const inAt = text(fd, "check_in", 5);
  const outAt = text(fd, "check_out", 5);
  const ret = `/admin/hr/attendance?day=${day}`;
  if (!isId(emp) || !isDate(day) || !/^\d\d:\d\d$/.test(inAt)) back(ret, "Pick an employee, a day and a check-in time.");
  const { data: e } = await supabase.from("employees").select("centre_id").eq("id", emp).maybeSingle();
  const { error } = await supabase.from("attendance").upsert({
    employee_id: emp, day, centre_id: e?.centre_id, method: "manual", check_in: fromISTInput(`${day}T${inAt}`),
    check_out: /^\d\d:\d\d$/.test(outAt) ? fromISTInput(`${day}T${outAt}`) : null, note: optText(fd, "note", 200),
  }, { onConflict: "employee_id,day" });
  revalidatePath("/admin/hr/attendance");
  back(ret, friendly(error), "Attendance saved.");
}

/** Saves the week grid: field "<employeeId>|<dayIndex>" holds a shift id or "none". */
export async function saveRosterWeek(fd) {
  const { supabase } = await requirePermission("hr.roster.manage");
  const week = text(fd, "week", 10);
  const ret = `/admin/hr/rosters?week=${week}&centre=${text(fd, "centre", 36)}`;
  if (!isDate(week)) back(ret, "Pick a week.");
  const set = [];
  const clear = [];
  for (const emp of fd.getAll("employee_id").map(String).filter(isId)) {
    for (let i = 0; i < 7; i++) {
      const day = new Date(Date.parse(week) + i * 86400000).toISOString().slice(0, 10);
      const shift = text(fd, `${emp}|${i}`, 36);
      (isId(shift) ? set : clear).push({ employee_id: emp, day, shift_id: shift });
    }
  }
  if (set.length) {
    const { error } = await supabase.from("roster_assignments").upsert(set, { onConflict: "employee_id,day" });
    if (error) back(ret, friendly(error));
  }
  for (const c of clear) await supabase.from("roster_assignments").delete().eq("employee_id", c.employee_id).eq("day", c.day);
  revalidatePath("/admin/hr/rosters");
  back(ret, null, "Roster saved.");
}
