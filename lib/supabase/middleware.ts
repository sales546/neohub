import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { signedInUser } from "./session";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return supabaseResponse;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  let user;
  try {
    user = await signedInUser(supabase);
  } catch {
    // Could not check: let the page run its own check, which shows the error page instead of the login page.
    return supabaseResponse;
  }

  const path = request.nextUrl.pathname;
  // Same gate for the staff admin and the client portal, each with its own login page.
  const area = path.startsWith("/portal") ? "/portal" : "/admin";
  const isLoginRoute = path === `${area}/login` || path === "/portal/welcome";

  if (!isLoginRoute && !user) {
    const redirectUrl = request.nextUrl.clone();
    const nextTarget = `${path}${request.nextUrl.search}`;
    redirectUrl.pathname = `${area}/login`;
    redirectUrl.search = "";
    redirectUrl.searchParams.set("next", nextTarget);
    const response = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      response.cookies.set(cookie.name, cookie.value);
    });
    return response;
  }

  // "?error=" means the page sent a signed-in user here on purpose (wrong account type); bouncing back would loop.
  if (isLoginRoute && path !== "/portal/welcome" && user && !request.nextUrl.searchParams.has("error")) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = area;
    redirectUrl.search = "";
    const response = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      response.cookies.set(cookie.name, cookie.value);
    });
    return response;
  }

  return supabaseResponse;
}
