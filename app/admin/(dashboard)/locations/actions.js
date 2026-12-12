"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { INVENTORY_KINDS, INVENTORY_STATUSES } from "@/lib/admin/inventory";

const text = (formData, key, max = 200) => String(formData.get(key) || "").trim().slice(0, max);
const slugify = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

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
  if (error.code === "23505") return "That name or code is already used.";
  if (error.code === "42501" || /row-level security/i.test(error.message)) return "Your role can't make this change.";
  return error.message || "Could not save.";
}

export async function createCity(formData) {
  const { supabase } = await requireAdmin();
  const name = text(formData, "name", 80);
  const state = text(formData, "state", 80);
  const gstin = text(formData, "gstin", 15).toUpperCase() || null;
  if (!name || !state) back("/admin/locations", "City name and state are required.");
  if (gstin && !/^[0-9]{2}[A-Z0-9]{13}$/.test(gstin)) back("/admin/locations", "GSTIN must be 15 characters, starting with the 2-digit state code.");

  const { error } = await supabase.from("cities").insert({
    name,
    slug: slugify(name),
    state,
    gstin,
    legal_entity_name: text(formData, "legal_entity_name", 160) || null,
  });
  revalidatePath("/admin", "layout");
  back("/admin/locations", friendly(error));
}

export async function createCentre(formData) {
  const { supabase } = await requireAdmin();
  const cityId = text(formData, "city_id", 36);
  const name = text(formData, "name", 120);
  const address = text(formData, "address", 300);
  const seats = amount(formData, "seat_capacity");
  if (!cityId || !name || !address) back("/admin/locations", "City, centre name and address are required.");
  if (Number.isNaN(seats)) back("/admin/locations", "Seat capacity must be a positive number.");

  const { error } = await supabase.from("centres").insert({
    city_id: cityId,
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

export async function createInventoryUnit(formData) {
  const { supabase } = await requireAdmin();
  const centreId = text(formData, "centre_id", 36);
  const path = `/admin/locations/${centreId}`;
  const kind = text(formData, "kind", 30);
  const code = text(formData, "code", 40);
  const seats = amount(formData, "seats");
  const monthly = amount(formData, "monthly_rate");
  const hourly = amount(formData, "hourly_rate");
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
  const { supabase } = await requireAdmin();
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
