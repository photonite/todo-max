import { authorizeSave, readSaveForm } from "@/lib/form-operations/save-request";
import { setDropPinsMutation } from "@/lib/todos/board-mutations";

export async function POST(request: Request) {
  const authorized = await authorizeSave(request);
  if (authorized.response) return authorized.response;
  const body = await readSaveForm(request);
  if (body.response) return body.response;
  const mode = body.form.get("mode");
  if (mode !== "block" && mode !== "pin") return new Response("Invalid pin mode", { status: 400 });
  await setDropPinsMutation(mode, authorized.actor);
  return Response.json({});
}
