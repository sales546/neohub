/** Metres between two lat/lng points (haversine). */
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export const daysInMonth = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();

/** Inclusive days of [from, to] that fall inside the month. */
export function overlapDays(month: string, from: string, to: string) {
  const start = `${month}-01`;
  const end = `${month}-${String(daysInMonth(month)).padStart(2, "0")}`;
  const a = from > start ? from : start;
  const b = to < end ? to : end;
  return a > b ? 0 : Math.round((Date.parse(b) - Date.parse(a)) / 86400000) + 1;
}

/**
 * Monthly pay: salary less loss-of-pay days. LOP = unpaid leave + rostered days with no attendance and no approved leave.
 * Days with no roster are treated as worked, so centres that don't roster yet aren't docked.
 */
export function payroll(o: { salary: number; month: string; unpaidLeaveDays: number; absentRosteredDays: number }) {
  const days = daysInMonth(o.month);
  const lop = Math.min(days, o.unpaidLeaveDays + o.absentRosteredDays);
  return { days, lop, payable: Math.round((o.salary * (days - lop)) / days) };
}
