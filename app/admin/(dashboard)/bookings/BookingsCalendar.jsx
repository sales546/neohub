"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import MonthCalendar from "@/components/ui/month-calendar";
import { parseIso } from "@/lib/dates";

const KINDS = { client: { label: "Client", tone: "fy-k-meeting" }, guest: { label: "Guest", tone: "fy-k-review" } };

/** The month's bookings. Picking a day opens it below. */
export default function BookingsCalendar({ day, today, centre, events }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [shown, setShown] = useState({ day, picked: day });
  if (shown.day !== day) setShown({ day, picked: day });
  return (
    <div data-pending={pending}>
      <MonthCalendar
        events={events}
        kinds={KINDS}
        value={shown.picked}
        today={parseIso(today)}
        empty="No bookings this day."
        onChange={(picked) => {
          setShown({ day, picked });
          start(() => router.push(`/admin/bookings?day=${picked}&centre=${centre}`, { scroll: false }));
        }}
      />
    </div>
  );
}
