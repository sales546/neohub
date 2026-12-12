"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin";
import { back, friendly, text } from "@/lib/admin/form";

export async function markTdsCertificate(fd) {
  const { supabase } = await requirePermission("payments.manage");
  const { error } = await supabase.from("payments").update({ tds_certificate_received: true }).eq("id", text(fd, "id", 36));
  revalidatePath("/admin/payments");
  back("/admin/payments?tab=tds", friendly(error), error ? undefined : "Marked as received.");
}
