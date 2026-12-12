import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const BUCKETS = ["company-documents", "centre-files"];

// Short-lived signed link; storage policies decide whether this user may read the file.
export async function GET(request: NextRequest) {
  const bucket = request.nextUrl.searchParams.get("bucket") || "";
  const path = request.nextUrl.searchParams.get("path") || "";
  if (!BUCKETS.includes(bucket) || !/^[0-9a-f-]{36}\/[\w.\- ]{1,200}$/.test(path)) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60);
  if (error || !data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.redirect(data.signedUrl);
}
