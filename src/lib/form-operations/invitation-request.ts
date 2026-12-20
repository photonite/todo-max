import { authorizeSave, readSaveForm } from "./save-request";

export async function readInvitationRequest(request: Request) {
  const authorized = await authorizeSave(request);
  if (authorized.response) return { response: authorized.response };
  const body = await readSaveForm(request);
  if (body.response) return { response: body.response };
  const token = body.form.get("token");
  if (typeof token !== "string" || !token) return { response: new Response("Invalid invitation", { status: 400 }) };
  return { actor: authorized.actor, token };
}
