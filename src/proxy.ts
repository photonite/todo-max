import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isTodoPath, safeReturnPath } from "@/lib/sharing/return-path";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/env";

// Refreshes the session cookies. Authorization happens in requireUser() and in RLS.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Someone already signed in has no use for the login page: send them on.
  if (user && request.method === "GET" && request.nextUrl.pathname === "/login") {
    const url = request.nextUrl.clone();
    const next = safeReturnPath(request.nextUrl.searchParams.get("next") ?? undefined);
    const [path, query = ""] = next.split("?");
    url.pathname = path;
    url.search = query ? `?${query}` : "";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  // A signed-out visitor following a todo link: carry the path through sign-in.
  const { pathname } = request.nextUrl;
  if (!user && request.method === "GET" && isTodoPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    // With the step an email button asked for, if that is all the query is.
    const withStep = safeReturnPath(pathname + request.nextUrl.search);
    url.search = `?next=${encodeURIComponent(withStep === "/" ? pathname : withStep)}`;
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/((?!api/form-saves/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
