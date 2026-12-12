"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { back, friendly, isDate, isId, text } from "@/lib/admin/form";

/** Saves ticked items (and an optional photo) for one checklist on one day. Complete when every item is ticked. */
export async function saveRun(fd) {
  const { supabase, can } = await requireAdmin();
  const id = text(fd, "checklist_id", 36);
  const day = text(fd, "day", 10);
  if (!isId(id) || !isDate(day)) back("/admin/checklists", "Unknown checklist.");
  const { data: list } = await supabase.from("checklists").select("centre_id, items, needs_photo").eq("id", id).maybeSingle();
  if (!list || !can("checklists.run")) back("/admin/checklists", "You can't run this checklist.");
  const done = fd.getAll("item").map(String).filter((i) => list.items.includes(i));
  const { data: prev } = await supabase.from("checklist_runs").select("photo_path").eq("checklist_id", id).eq("day", day).maybeSingle();
  let photo = prev?.photo_path || null;
  const file = fd.get("photo");
  if (file && typeof file !== "string" && file.size) {
    if (file.size > 4 * 1024 * 1024 || !/^image\//.test(file.type)) back("/admin/checklists", "Photo must be an image under 4 MB.");
    photo = `${list.centre_id}/${day}-${id.slice(0, 8)}-${crypto.randomUUID().slice(0, 6)}.${file.type.split("/")[1].replace("jpeg", "jpg")}`;
    const { error } = await supabase.storage.from("centre-files").upload(photo, file, { contentType: file.type });
    if (error) back("/admin/checklists", `Photo upload failed: ${error.message}`);
  }
  const complete = done.length === list.items.length && (!list.needs_photo || photo);
  const { error } = await supabase.from("checklist_runs").upsert({ checklist_id: id, day, done_items: done, photo_path: photo, completed_at: complete ? new Date().toISOString() : null }, { onConflict: "checklist_id,day" });
  revalidatePath("/admin/checklists");
  back("/admin/checklists", friendly(error), complete ? "Checklist complete." : "Progress saved.");
}
