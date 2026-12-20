import { translatorFor } from "@/i18n/translate";
import { authorizeSave, readSaveForm } from "@/lib/form-operations/save-request";
import { isBoardId } from "@/lib/todos/boards";
import { updateDescriptionMutation } from "@/lib/todos/edit-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const authorized = await authorizeSave(request);
  if (authorized.response) return authorized.response;
  const { id } = await params;
  if (!isBoardId(id)) return new Response("Invalid todo", { status: 400 });
  const body = await readSaveForm(request);
  if (body.response) return body.response;
  const result = await updateDescriptionMutation(id, body.form, authorized.actor, translatorFor(authorized.locale, "errors"));
  if (result.uncertain) return new Response("Save outcome unknown", { status: 503 });
  return Response.json(result);
}
