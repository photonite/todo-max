import { NextResponse, type NextRequest } from "next/server";
import { RETURN_COOKIE, safeReturnPath } from "@/lib/sharing/return-path";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  // Use the Host header so the redirect stays on the origin that holds the cookies.
  const host = request.headers.get("host") ?? request.nextUrl.host;
  const origin = `${request.nextUrl.protocol}//${host}`;
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const path = safeReturnPath(request.cookies.get(RETURN_COOKIE)?.value);
      const response = NextResponse.redirect(`${origin}${path}`);
      response.cookies.delete(RETURN_COOKIE);
      return response;
    }
  }
  return NextResponse.redirect(`${origin}/login?error=signin`);
}
