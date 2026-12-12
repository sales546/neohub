"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { INVENTORY_KINDS, INVENTORY_STATUSES, todayIST } from "@/lib/admin/inventory";

const text = (formData, key, max = 200) => String(formData.get(key) || "").trim().slice(0, max);
const slugify = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const isId = (value) => /^[0-9a-f-]{36}$/.test(value);

function amount(formData, key) {
  const raw = text(formData, key, 20);
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : NaN;
}

function back(path, error) {
  redirect(error ? `${path}?error=${encodeURIComponent(error)}` : path);
}

// Postgres errors become one readable line; row-level security refusals read as a permission problem.
function friendly(error) {
  if (!error) return null;
  if (error.code === "23505") return "That name, code or GSTIN is already used.";
  if (error.code === "23P01") return "That unit is already allocated for part of those dates.";
  if (error.code === "23514") return "One of the values isn't allowed. Check the format and try again.";
  if (error.code === "42501" || /row-level security/i.test(error.message)) return "Your role can't make this change.";
  return error.message || "Could not save.";
}

export async function createCity(formData) {
  const { supabase } = await requirePermission("locations.city.manage");
  const name = text(formData, "name", 80);
  const state = text(formData, "state", 80);
  if (!name || !state) back("/admin/locations", "City name and state are required.");

  const { error } = await supabase.from("cities").insert({ name, slug: slugify(name), state });
  revalidatePath("/admin", "layout");
  back("/admin/locations", friendly(error));
}

export async function createCentre(formData) {
  const { supabase } = await requirePermission("locations.centre.create");
  const cityId = text(formData, "city_id", 36);
  const gstId = text(formData, "gst_registration_id", 36);
  const name = text(formData, "name", 120);
  const address = text(formData, "address", 300);
  const seats = amount(formData, "seat_capacity");
  if (!isId(cityId) || !name || !address) back("/admin/locations", "City, centre name and address are required.");
  if (Number.isNaN(seats)) back("/admin/locations", "Seat capacity must be a positive number.");

  const { error } = await supabase.from("centres").insert({
    city_id: cityId,
    gst_registration_id: isId(gstId) ? gstId : null,
    name,
    slug: slugify(name),
    address,
    hours: text(formData, "hours", 60) || null,
    is_24h: formData.get("is_24h") === "on",
    seat_capacity: seats,
  });
  revalidatePath("/admin", "layout");
  back("/admin/locations", friendly(error));
}

export async function createLegalEntity(formData) {
  const { supabase } = await requirePermission("finance.entity.manage");
  const name = text(formData, "name", 160);
  const pan = text(formData, "pan", 10).toUpperCase() || null;
  if (!name) back("/admin/locations", "Legal entity name is required.");
  if (pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) back("/admin/locations", "PAN must look like ABCDE1234F.");

  const { error } = await supabase.from("legal_entities").insert({ name, pan });
  revalidatePath("/admin/locations");
  back("/admin/locations", friendly(error));
}

export async function createGstRegistration(formData) {
  const { supabase } = await requirePermission("finance.entity.manage");
  const entityId = text(formData, "legal_entity_id", 36);
  const gstin = text(formData, "gstin", 15).toUpperCase();
  const state = text(formData, "state", 80);
  if (!isId(entityId) || !state) back("/admin/locations", "Pick a legal entity and enter the state.");
  if (!/^[0-9]{2}[A-Z0-9]{13}$/.test(gstin)) back("/admin/locations", "GSTIN must be 15 characters, starting with the 2-digit state code.");

  const { error } = await supabase.from("gst_registrations").insert({
    legal_entity_id: entityId,
    gstin,
    state,
    registered_address: text(formData, "registered_address", 300) || null,
  });
  revalidatePath("/admin/locations");
  back("/admin/locations", friendly(error));
}

/** Opening hours drive SLA timers; the location is the check-in geofence. */
export async function setCentreHours(formData) {
  const { supabase } = await requirePermission("locations.centre.update");
  const centreId = text(formData, "centre_id", 36);
  const path = `/admin/locations/${centreId}`;
  if (!isId(centreId)) back("/admin/locations", "Unknown centre.");
  const time = (k, fallback) => (/^\d\d:\d\d$/.test(text(formData, k, 5)) ? text(formData, k, 5) : fallback);
  const coord = (k, max) => {
    const raw = text(formData, k, 20);
    const v = Number(raw);
    return raw && Number.isFinite(v) && Math.abs(v) <= max ? v : null;
  };
  const { error } = await supabase.from("centres").update({
    is_24h: formData.get("is_24h") === "on", opens_at: time("opens_at", "09:00"), closes_at: time("closes_at", "21:00"), lat: coord("lat", 90), lng: coord("lng", 180),
  }).eq("id", centreId);
  revalidatePath(path);
  back(path, friendly(error));
}

export async function setCentreGstRegistration(formData) {
  const { supabase } = await requirePermission("finance.entity.manage");
  const centreId = text(formData, "centre_id", 36);
  const gstId = text(formData, "gst_registration_id", 36);
  const path = `/admin/locations/${centreId}`;
  if (!isId(centreId)) back("/admin/locations", "Unknown centre.");

  const { error } = await supabase
    .from("centres")
    .update({ gst_registration_id: isId(gstId) ? gstId : null })
    .eq("id", centreId);
  revalidatePath(path);
  back(path, friendly(error));
}

export async function createInventoryUnit(formData) {
  const { supabase } = await requirePermission("locations.inventory.manage");
  const centreId = text(formData, "centre_id", 36);
  const path = `/admin/locations/${centreId}`;
  const kind = text(formData, "kind", 30);
  const code = text(formData, "code", 40);
  const seats = amount(formData, "seats");
  const monthly = amount(formData, "monthly_rate");
  const hourly = amount(formData, "hourly_rate");
  if (!isId(centreId)) back("/admin/locations", "Unknown centre.");
  if (!INVENTORY_KINDS.includes(kind) || !code) back(path, "Pick a type and enter a code, such as D-12 or Cabin 4.");
  if ([seats, monthly, hourly].some(Number.isNaN)) back(path, "Seats and rates must be positive numbers.");

  const { error } = await supabase.from("inventory_units").insert({
    centre_id: centreId,
    kind,
    code,
    seats: seats ?? 1,
    monthly_rate: monthly,
    hourly_rate: hourly,
    notes: text(formData, "notes", 300) || null,
  });
  revalidatePath(path);
  back(path, friendly(error));
}

export async function updateInventoryStatus(formData) {
  const { supabase } = await requirePermission("locations.inventory.manage");
  const centreId = text(formData, "centre_id", 36);
  const path = `/admin/locations/${centreId}`;
  const status = text(formData, "status", 20);
  if (!INVENTORY_STATUSES.includes(status)) back(path, "Unknown status.");

  const { error } = await supabase
    .from("inventory_units")
    .update({ status })
    .eq("id", text(formData, "id", 36))
    .eq("centre_id", centreId);
  revalidatePath(path);
  back(path, friendly(error));
}

export async function createAllocation(formData) {
  const { supabase } = await requirePermission("inventory.allocation.manage");
  const centreId = text(formData, "centre_id", 36);
  const path = `/admin/locations/${centreId}`;
  const unitId = text(formData, "inventory_unit_id", 36);
  const client = text(formData, "client_name", 160);
  const seats = amount(formData, "seats");
  const rate = amount(formData, "monthly_rate");
  const startsOn = text(formData, "starts_on", 10);
  const endsOn = text(formData, "ends_on", 10);
  if (!isId(centreId) || !isId(unitId)) back(path, "Pick a unit to allocate.");
  if (!client) back(path, "Enter the client's name.");
  if (!isDate(startsOn) || (endsOn && !isDate(endsOn))) back(path, "Enter valid start and end dates.");
  if (endsOn && endsOn < startsOn) back(path, "The end date must be on or after the start date.");
  if (!seats || Number.isNaN(seats) || Number.isNaN(rate)) back(path, "Seats must be at least 1 and the rate a positive number.");

  // The unit must belong to this centre; RLS also limits it to the user's scope.
  const { data: unit } = await supabase.from("inventory_units").select("id").eq("id", unitId).eq("centre_id", centreId).maybeSingle();
  if (!unit) back(path, "That unit isn't at this centre.");

  const { error } = await supabase.from("inventory_allocations").insert({
    inventory_unit_id: unitId,
    client_name: client,
    seats,
    monthly_rate: rate,
    starts_on: startsOn,
    ends_on: endsOn || null,
  });
  revalidatePath(path);
  back(path, friendly(error));
}

export async function endAllocation(formData) {
  const { supabase } = await requirePermission("inventory.allocation.manage");
  const centreId = text(formData, "centre_id", 36);
  const path = `/admin/locations/${centreId}`;
  const id = text(formData, "id", 36);
  const reason = text(formData, "release_reason", 200) || null;
  if (!isId(id)) back(path, "Unknown allocation.");

  const { data: row } = await supabase.from("inventory_allocations").select("starts_on").eq("id", id).maybeSingle();
  if (!row) back(path, "Unknown allocation.");
  const today = todayIST();
  // Not started yet: cancel it. Otherwise it ends today and stops counting as occupied.
  const change =
    row.starts_on > today
      ? { status: "cancelled", release_reason: reason }
      : { status: "ended", ends_on: today, release_reason: reason };

  const { error } = await supabase.from("inventory_allocations").update(change).eq("id", id);
  revalidatePath(path);
  back(path, friendly(error));
}
