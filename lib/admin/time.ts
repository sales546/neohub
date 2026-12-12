// India time helpers. Timestamps are stored in UTC; forms and screens use IST (UTC+5:30).
const IST_MS = 330 * 60_000;

/** ISO timestamp -> value for <input type="datetime-local"> in IST. */
export const toISTInput = (iso: string | null | undefined) => (iso ? new Date(new Date(iso).getTime() + IST_MS).toISOString().slice(0, 16) : "");

/** "2027-01-05T10:30" typed in IST -> ISO timestamp, or null when invalid. */
export function fromISTInput(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00+05:30`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export const fmtDateTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—";

export const fmtDate = (day: string | null | undefined) =>
  day ? new Date(`${day.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }) : "—";

export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });

/** Current month in IST as YYYY-MM. */
export const thisMonthIST = () => new Date(Date.now() + IST_MS).toISOString().slice(0, 7);

/** Today in IST as YYYY-MM-DD. */
export const todayISTDate = () => new Date(Date.now() + IST_MS).toISOString().slice(0, 10);

/** Current IST clock time as HH:MM. */
export const nowISTClock = () => new Date(Date.now() + IST_MS).toISOString().slice(11, 16);
