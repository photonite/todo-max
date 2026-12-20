import { endLocalSession } from "@/lib/auth-transition";
import { isSameOrigin, readSaveForm } from "@/lib/form-operations/save-request";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response("Invalid origin", { status: 403 });
  const body = await readSaveForm(request);
  if (body.response) return body.response;
  const token = body.form.get("token");
  if (typeof token !== "string" || !token) return new Response("Invalid invitation", { status: 400 });
  await endLocalSession();
  return Response.json({ destination: `/board-invite/${encodeURIComponent(token)}` });
}
