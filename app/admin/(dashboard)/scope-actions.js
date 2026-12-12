"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { SCOPE_COOKIE, parseScope } from "@/lib/admin/scope";

export async function setScope(value) {
  await requireAdmin();
  const scope = parseScope(String(value || ""));
  const store = await cookies();
  if (scope.kind === "all") store.delete(SCOPE_COOKIE);
  else store.set(SCOPE_COOKIE, `${scope.kind}:${scope.id}`, { path: "/admin", httpOnly: true, sameSite: "lax", secure: true, maxAge: 60 * 60 * 24 * 180 });
  revalidatePath("/admin", "layout");
}
