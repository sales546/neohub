import { cache } from "react";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

export const SCOPE_COOKIE = "nh_scope";

export type City = { id: string; name: string; slug: string; state: string; is_active: boolean };
export type Centre = {
  id: string;
  city_id: string;
  name: string;
  slug: string;
  address: string;
  hours: string | null;
  is_24h: boolean;
  seat_capacity: number | null;
  gst_registration_id: string | null;
  is_active: boolean;
};
export type Scope = { kind: "all" } | { kind: "city"; id: string } | { kind: "centre"; id: string };

/**
 * Cities and centres this user may see (row-level security does the filtering).
 * ready=false means the locations migration has not been applied yet.
 */
export const loadLocations = cache(async (supabase: SupabaseClient) => {
  const [cities, centres] = await Promise.all([
    supabase.from("cities").select("id, name, slug, state, is_active").order("name"),
    supabase
      .from("centres")
      .select("id, city_id, name, slug, address, hours, is_24h, seat_capacity, gst_registration_id, is_active")
      .order("name"),
  ]);
  if (cities.error || centres.error) return { cities: [] as City[], centres: [] as Centre[], ready: false };
  return { cities: (cities.data || []) as City[], centres: (centres.data || []) as Centre[], ready: true };
});

export function parseScope(value: string | undefined): Scope {
  const match = /^(city|centre):([0-9a-f-]{36})$/.exec(value || "");
  return match ? { kind: match[1] as "city" | "centre", id: match[2] } : { kind: "all" };
}

export async function readScope(): Promise<Scope> {
  return parseScope((await cookies()).get(SCOPE_COOKIE)?.value);
}

/** Centres inside the current scope. A scope pointing at something the user can't see falls back to all. */
export function centresInScope(scope: Scope, centres: Centre[]): Centre[] {
  if (scope.kind === "city") {
    const inCity = centres.filter((c) => c.city_id === scope.id);
    return inCity.length ? inCity : centres;
  }
  if (scope.kind === "centre") {
    const one = centres.filter((c) => c.id === scope.id);
    return one.length ? one : centres;
  }
  return centres;
}

/** Centres the user can see, narrowed by the switcher, plus their ids for `.in("centre_id", ids)`. */
export async function scopedCentres(supabase: SupabaseClient) {
  const [{ centres, cities }, scope] = await Promise.all([loadLocations(supabase), readScope()]);
  const visible = centresInScope(scope, centres);
  return { centres: visible, allCentres: centres, cities, ids: visible.map((c) => c.id), byId: Object.fromEntries(centres.map((c) => [c.id, c])) };
}
