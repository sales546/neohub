import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

// Form parsing shared by server actions. Every value from a form is untrusted.
export const text = (fd: FormData, key: string, max = 200) => String(fd.get(key) ?? "").trim().slice(0, max);
export const optText = (fd: FormData, key: string, max = 200) => text(fd, key, max) || null;
export const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);
export const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Positive number, null when blank, NaN when invalid. */
export function num(fd: FormData, key: string) {
  const raw = text(fd, key, 20);
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : NaN;
}

export const slugify = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

/** Every save ends here, so no list opened in the last minute keeps showing the old rows. */
export function back(path: string, error?: string | null, notice?: string): never {
  revalidatePath("/admin", "layout");
  const q = error ? `error=${encodeURIComponent(error)}` : notice ? `notice=${encodeURIComponent(notice)}` : "";
  redirect(q ? `${path}${path.includes("?") ? "&" : "?"}${q}` : path);
}

/** Postgres errors as one readable line; RLS refusals read as a permission problem. */
export function friendly(error: { code?: string; message?: string } | null | undefined) {
  if (!error) return null;
  if (error.code === "23505") return "That already exists (duplicate name, number or GSTIN).";
  if (error.code === "23P01") return "That clashes with an existing booking or allocation for the same time.";
  if (error.code === "23503") return "It is still used elsewhere, or points at something that no longer exists.";
  if (error.code === "23514" || error.code === "P0001") return error.message?.includes("check constraint") ? "One of the values isn't allowed. Check the format." : error.message || "Not allowed.";
  if (error.code === "42501" || /row-level security|not allowed/i.test(error.message || "")) return "Your role can't make this change.";
  return error.message || "Could not save.";
}
