export const INVENTORY_KINDS = ["desk", "cabin", "meeting_room", "conference_hall", "virtual_office"] as const;
export const INVENTORY_STATUSES = ["available", "blocked", "maintenance"] as const;

export const KIND_LABELS: Record<string, string> = {
  desk: "Desk",
  cabin: "Cabin",
  meeting_room: "Meeting room",
  conference_hall: "Conference hall",
  virtual_office: "Virtual office",
};

export type UnitRow = { id: string; kind: string; seats: number; status: string };
export type AllocationRow = { inventory_unit_id: string; seats: number; starts_on: string; ends_on: string | null; status: string };

/** Today's date in India as YYYY-MM-DD, the format Postgres dates come back in. */
export const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export function isLive(a: AllocationRow, day: string) {
  return a.status === "active" && a.starts_on <= day && (!a.ends_on || a.ends_on >= day);
}

/**
 * Seat occupancy for desks and cabins (rooms are booked by the hour, not allocated).
 * Blocked and maintenance units are left out of sellable capacity.
 */
export function occupancy(units: UnitRow[], allocations: AllocationRow[], day = todayIST()) {
  const seated = units.filter((u) => (u.kind === "desk" || u.kind === "cabin") && u.status === "available");
  const ids = new Set(seated.map((u) => u.id));
  const total = seated.reduce((sum, u) => sum + (u.seats || 0), 0);
  const taken = Math.min(
    total,
    allocations.filter((a) => ids.has(a.inventory_unit_id) && isLive(a, day)).reduce((sum, a) => sum + (a.seats || 0), 0),
  );
  return { total, taken, percent: total ? Math.round((taken / total) * 100) : null };
}
