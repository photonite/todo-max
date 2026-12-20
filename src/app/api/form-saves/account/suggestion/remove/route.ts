import { authorizeSave, readSaveForm } from "@/lib/form-operations/save-request";
import { removeSuggestionMutation } from "@/lib/todos/account-preference-mutations";

export async function POST(request: Request) {
  const authorized = await authorizeSave(request);
  if (authorized.response) return authorized.response;
  const body = await readSaveForm(request);
  if (body.response) return body.response;
  const canonical = body.form.get("canonical");
  if (typeof canonical !== "string" || !canonical) return new Response("Invalid suggestion", { status: 400 });
  await removeSuggestionMutation(canonical, authorized.actor);
  return Response.json({});
}
