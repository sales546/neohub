"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin";
import { RESOURCES } from "@/lib/admin/resources";
import { back, friendly, isDate, isId, text } from "@/lib/admin/form";
import { fromISTInput } from "@/lib/admin/time";

// Only fields listed in the resource config are ever written; the table name never comes from the form.
function parse(cfg, fd) {
  const fields = [...(cfg.centre ? [{ name: "centre_id", type: "centre", required: cfg.centre === true }] : []), ...cfg.fields];
  const row = {};
  for (const f of fields) {
    const raw = text(fd, f.name, f.type === "textarea" || f.type === "list" ? 4000 : 300);
    let value;
    switch (f.type) {
      case "checkbox": value = fd.get(f.name) === "on"; break;
      case "number": value = raw === "" ? null : Number(raw); if (value !== null && (!Number.isFinite(value) || value < 0)) return `${f.label} must be a positive number.`; break;
      case "date": value = raw || null; if (value && !isDate(value)) return `${f.label} is not a valid date.`; break;
      case "time": value = raw || null; if (value && !/^\d{2}:\d{2}$/.test(value)) return `${f.label} is not a valid time.`; break;
      case "datetime": value = raw ? fromISTInput(raw) : null; if (raw && !value) return `${f.label} is not a valid date and time.`; break;
      case "list": value = raw.split(/\n|,/).map((s) => s.trim()).filter(Boolean).slice(0, 50); if (!value.length) value = null; break;
      case "ref": case "centre": value = raw === "none" || raw === "" ? null : raw; if (value && !isId(value)) return `Pick a valid ${f.label.toLowerCase()}.`; break;
      case "select": value = raw; if (!f.options.some(([v]) => v === value)) return `Pick a valid ${f.label.toLowerCase()}.`; break;
      case "email": value = raw || null; if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return `${f.label} is not a valid email.`; break;
      default: value = raw || null;
    }
    if (f.required && (value === null || value === "")) return `${f.label} is required.`;
    row[f.name] = value;
  }
  return row;
}

export async function saveResource(fd) {
  const cfg = RESOURCES[text(fd, "_resource", 40)];
  if (!cfg) back("/admin", "Unknown page.");
  const { supabase } = await requirePermission(cfg.write);
  const row = parse(cfg, fd);
  if (typeof row === "string") back(cfg.path, row);
  const id = text(fd, "_id", 36);
  const { error } = id && isId(id) ? await supabase.from(cfg.table).update(row).eq("id", id) : await supabase.from(cfg.table).insert(row);
  revalidatePath(cfg.path);
  back(cfg.path, friendly(error), error ? undefined : "Saved.");
}

export async function deleteResource(fd) {
  const cfg = RESOURCES[text(fd, "_resource", 40)];
  if (!cfg) back("/admin", "Unknown page.");
  const { supabase } = await requirePermission(cfg.write);
  const id = text(fd, "_id", 36);
  if (!isId(id)) back(cfg.path, "Unknown row.");
  const { error } = await supabase.from(cfg.table).delete().eq("id", id);
  revalidatePath(cfg.path);
  back(cfg.path, friendly(error), error ? undefined : "Deleted.");
}
