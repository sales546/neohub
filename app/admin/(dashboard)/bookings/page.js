import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { fmtTime, todayISTDate } from "@/lib/admin/time";
import { addDays, inr } from "@/lib/billing";
import { cancelBooking, createBooking } from "./actions";
import { centreOptions, Field, Notices, PickSelect } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { ConfirmSubmit } from "@/components/ui/form-fields";
import { DateField, SubmitButton } from "@/components/ui/form-fields";
import InkStrokeCheckbox from "@/components/ui/ink-stroke-checkbox";
import FilterForm from "@/components/admin/FilterForm";
import BookingsCalendar from "./BookingsCalendar";

const istDay = (iso) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const istClock = (iso) => new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });

export default async function BookingsPage({ searchParams }) {
  const sp = await searchParams;
  const day = /^\d{4}-\d{2}-\d{2}$/.test(sp.day || "") ? sp.day : todayISTDate();
  const { supabase } = await requirePermission("bookings.manage");
  const { centres } = await scopedCentres(supabase);
  const centre = centres.find((c) => c.id === sp.centre) || centres[0];
  const ret = `/admin/bookings?day=${day}&centre=${centre?.id || ""}`;
  const [{ data: rooms }, { data: bookings }, { data: companies }] = centre ? await Promise.all([
    supabase.from("inventory_units").select("id, code, kind, seats, hourly_rate").eq("centre_id", centre.id).in("kind", ["meeting_room", "conference_hall"]).neq("status", "blocked").order("code"),
    supabase.from("bookings").select("*, companies(legal_name)").eq("centre_id", centre.id).neq("status", "cancelled")
      .gte("starts_at", `${addDays(`${day.slice(0, 7)}-01`, -7)}T00:00:00+05:30`).lt("starts_at", `${addDays(`${day.slice(0, 7)}-01`, 45)}T00:00:00+05:30`).order("starts_at"),
    supabase.from("companies").select("id, legal_name").eq("centre_id", centre.id).neq("status", "exited").order("legal_name"),
  ]) : [{ data: [] }, { data: [] }, { data: [] }];
  return (
    <>
      <PageHeader title="Room bookings" description="Meeting rooms by day. Client bookings use their monthly credit hours first; the rest are billed as add-ons." />
      <Notices sp={sp} />
      <FilterForm className="items-end">
        <PickSelect id="centre" name="centre" options={centreOptions(centres)} defaultValue={centre?.id} label="Centre" className="w-full sm:w-64" />
        <DateField name="day" defaultValue={day} required className="w-52" label="Day" />
        <Button asChild variant="ghost"><Link href={`/admin/bookings?day=${addDays(day, -1)}&centre=${centre?.id || ""}`}>← Day</Link></Button>
        <Button asChild variant="ghost"><Link href={`/admin/bookings?day=${addDays(day, 1)}&centre=${centre?.id || ""}`}>Day →</Link></Button>
      </FilterForm>
      {!(rooms || []).length ? <p className="text-sm text-muted-foreground">No meeting rooms at this centre. Add them under Locations → inventory.</p> : (
        <>
          <BookingsCalendar
            day={day}
            today={todayISTDate()}
            centre={centre.id}
            events={(bookings || []).map((b) => ({
              id: b.id,
              date: istDay(b.starts_at),
              from: istClock(b.starts_at),
              to: istClock(b.ends_at),
              title: b.companies?.legal_name || b.guest_name || "Guest",
              kind: b.companies ? "client" : "guest",
              extra: rooms.find((r) => r.id === b.inventory_unit_id)?.code,
            }))}
          />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rooms.map((r) => {
              const mine = (bookings || []).filter((b) => b.inventory_unit_id === r.id && istDay(b.starts_at) === day);
              return (
                <Card key={r.id}>
                  <CardHeader><CardTitle>{r.code}</CardTitle><p className="text-xs text-muted-foreground">{r.seats} seats{r.hourly_rate ? ` · ${inr(r.hourly_rate)}/hr` : ""}</p></CardHeader>
                  <CardContent className="grid gap-2 text-sm">
                    {mine.length ? mine.map((b) => (
                      <div key={b.id} className="flex items-center justify-between gap-2 rounded border p-2">
                        <span><strong>{fmtTime(b.starts_at)}–{fmtTime(b.ends_at)}</strong> · {b.companies?.legal_name || b.guest_name}{Number(b.credits_hours) ? " · credits" : Number(b.amount) ? ` · ${inr(b.amount)}` : ""}</span>
                        {!b.invoice_id ? <form action={cancelBooking}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="ret" value={ret} /><ConfirmSubmit size="sm" variant="ghost" title="Cancel this booking?" description="The room becomes free again." confirmLabel="Cancel booking" cancelLabel="Keep it">Cancel</ConfirmSubmit></form> : null}
                      </div>
                    )) : <p className="text-muted-foreground">Free all day.</p>}
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <Card>
            <CardHeader><CardTitle>New booking</CardTitle></CardHeader>
            <CardContent>
              <form action={createBooking} className="grid gap-3 md:grid-cols-4">
                <input type="hidden" name="day" value={day} /><input type="hidden" name="centre_id" value={centre.id} />
                <Field id="inventory_unit_id" label="Room"><PickSelect id="inventory_unit_id" name="inventory_unit_id" options={rooms.map((r) => [r.id, r.code])} /></Field>
                <Field id="start" label="Start (IST)"><Input id="start" name="start" type="time" required step={900} /></Field>
                <Field id="hours" label="Hours"><Input id="hours" name="hours" type="number" min={0.5} step={0.5} defaultValue={1} /></Field>
                <Field id="company_id" label="Client"><PickSelect id="company_id" name="company_id" options={(companies || []).map((c) => [c.id, c.legal_name])} blank="Guest (not a client)" /></Field>
                <Field id="guest_name" label="Guest name"><Input id="guest_name" name="guest_name" /></Field>
                <Field id="guest_phone" label="Guest phone"><Input id="guest_phone" name="guest_phone" /></Field>
                <InkStrokeCheckbox name="use_credits" defaultChecked label="Use client credits" className="self-end" />
                <SubmitButton className="self-end">Book</SubmitButton>
              </form>
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
