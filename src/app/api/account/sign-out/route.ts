import { endLocalSession } from "@/lib/auth-transition";
import { isSameOrigin } from "@/lib/form-operations/save-request";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response("Invalid origin", { status: 403 });
  await endLocalSession();
  return Response.json({ destination: "/login" });
}
