// SLA due times in business hours, India time (UTC+5:30, no daylight saving).
const IST = 330 * 60_000;

export type Hours = { is24h: boolean; opensAt?: string | null; closesAt?: string | null };

const minutesOf = (t: string | null | undefined, fallback: number) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(t || "");
  return m ? Number(m[1]) * 60 + Number(m[2]) : fallback;
};

/** Adds working minutes to `start`, skipping time outside the centre's daily hours. */
export function addBusinessMinutes(start: Date, minutes: number, hours: Hours): Date {
  if (hours.is24h) return new Date(start.getTime() + minutes * 60_000);
  const open = minutesOf(hours.opensAt, 9 * 60);
  const close = minutesOf(hours.closesAt, 21 * 60);
  if (close <= open) return new Date(start.getTime() + minutes * 60_000);
  // Work on IST wall-clock minutes since the epoch.
  let t = Math.floor((start.getTime() + IST) / 60_000);
  let left = minutes;
  for (let guard = 0; guard < 4000 && left > 0; guard++) {
    const dayStart = t - (t % 1440);
    const minuteOfDay = t - dayStart;
    if (minuteOfDay < open) t = dayStart + open;
    else if (minuteOfDay >= close) t = dayStart + 1440 + open;
    else {
      const step = Math.min(left, dayStart + close - t);
      t += step;
      left -= step;
    }
  }
  return new Date(t * 60_000 - IST);
}

export type SlaState = "met" | "ok" | "warning" | "breached" | "none";

export function slaState(due: string | null, doneAt: string | null, startedAt: string, now = new Date(), warnPct = 80): SlaState {
  if (!due) return "none";
  const dueMs = new Date(due).getTime();
  if (doneAt) return new Date(doneAt).getTime() <= dueMs ? "met" : "breached";
  const nowMs = now.getTime();
  if (nowMs > dueMs) return "breached";
  const start = new Date(startedAt).getTime();
  return (nowMs - start) / Math.max(1, dueMs - start) >= warnPct / 100 ? "warning" : "ok";
}
