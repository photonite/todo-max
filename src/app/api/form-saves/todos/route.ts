import { translatorFor } from "@/i18n/translate";
import { authorizeSave, readSaveForm } from "@/lib/form-operations/save-request";
import { createTodoMutation } from "@/lib/todos/create-mutation";

export async function POST(request: Request) {
  const authorized = await authorizeSave(request);
  if (authorized.response) return authorized.response;
  const body = await readSaveForm(request);
  if (body.response) return body.response;
  const result = await createTodoMutation(body.form, authorized.actor, translatorFor(authorized.locale, "errors"));
  if (result.uncertain) return new Response("Save outcome unknown", { status: 503 });
  return Response.json(result);
}
