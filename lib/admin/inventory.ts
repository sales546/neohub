export const INVENTORY_KINDS = ["desk", "cabin", "meeting_room", "conference_hall", "virtual_office"] as const;
export const INVENTORY_STATUSES = ["available", "reserved", "occupied", "blocked"] as const;

export const KIND_LABELS: Record<string, string> = {
  desk: "Desk",
  cabin: "Cabin",
  meeting_room: "Meeting room",
  conference_hall: "Conference hall",
  virtual_office: "Virtual office",
};

export type InventoryRow = { centre_id: string; kind: string; seats: number; status: string };

/** Seat-based occupancy: desks and cabins only, since rooms are booked by the hour. */
export function occupancy(rows: InventoryRow[]) {
  const seated = rows.filter((r) => r.kind === "desk" || r.kind === "cabin");
  const total = seated.reduce((sum, r) => sum + (r.seats || 0), 0);
  const taken = seated.filter((r) => r.status === "occupied").reduce((sum, r) => sum + (r.seats || 0), 0);
  return { total, taken, percent: total ? Math.round((taken / total) * 100) : null };
}
