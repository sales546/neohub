import { creditsLeft } from "@/lib/admin/bookings";
import { fmtDate, fmtTime, todayISTDate } from "@/lib/admin/time";
import { addDays } from "@/lib/billing";
import { requirePortal } from "@/lib/portal";
import { bookRoom, cancelBooking } from "../actions";
import { Field, Notices, PickSelect, Stat, StatGrid } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default async function PortalBookings({ searchParams }) {
  const sp = await searchParams;
  const today = todayISTDate();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(sp.day || "") && sp.day >= today ? sp.day : today;
  const { supabase, company } = await requirePortal();
  const [{ data: rooms }, { data: mine }, credits] = await Promise.all([
    supabase.from("inventory_units").select("id, code, seats").order("code"),
    supabase.from("bookings").select("id, starts_at, ends_at, credits_hours, inventory_units(code)").eq("status", "confirmed").gte("ends_at", new Date(`${today}T00:00:00+05:30`).toISOString()).order("starts_at"),
    creditsLeft(supabase, company.id, day.slice(0, 7)),
  ]);
  // Clients only see their own bookings, so taken slots surface as a clear error when booking.
  return (
    <>
      <PageHeader title="Meeting rooms" description={`Book rooms at ${company.centres?.name || "your centre"} using your monthly credit hours.`} />
      <Notices sp={sp} />
      <StatGrid>
        <Stat label="Credits left" value={`${credits.left} h`} hint={`of ${credits.allowance} h in ${day.slice(0, 7)}`} />
        <Stat label="Used" value={`${credits.spent} h`} />
      </StatGrid>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Book a room</CardTitle></CardHeader>
          <CardContent>
            {(rooms || []).length ? (
              <form action={bookRoom} className="grid gap-3 sm:grid-cols-2">
                <Field id="inventory_unit_id" label="Room"><PickSelect id="inventory_unit_id" name="inventory_unit_id" options={rooms.map((r) => [r.id, `${r.code} (${r.seats} seats)`])} /></Field>
                <Field id="day" label="Date"><Input id="day" name="day" type="date" min={today} max={addDays(today, 60)} defaultValue={day} required /></Field>
                <Field id="start" label="Start"><Input id="start" name="start" type="time" step={900} required /></Field>
                <Field id="hours" label="Hours"><Input id="hours" name="hours" type="number" min={0.5} step={0.5} defaultValue={1} /></Field>
                <Button type="submit" className="sm:justify-self-start">Book</Button>
              </form>
            ) : <p className="text-sm text-muted-foreground">No bookable rooms at your centre.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Your upcoming bookings</CardTitle></CardHeader>
          <CardContent className="grid gap-2 text-sm">
            {(mine || []).length ? mine.map((b) => (
              <div key={b.id} className="flex items-center justify-between">
                <span>{b.inventory_units?.code} · {fmtDate(b.starts_at.slice(0, 10))} {fmtTime(b.starts_at)}–{fmtTime(b.ends_at)}</span>
                {new Date(b.starts_at) > new Date() ? <form action={cancelBooking}><input type="hidden" name="id" value={b.id} /><Button type="submit" size="sm" variant="ghost">Cancel</Button></form> : null}
              </div>
            )) : <p className="text-muted-foreground">None.</p>}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
