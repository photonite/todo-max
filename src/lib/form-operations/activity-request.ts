import { isBoardId } from "@/lib/todos/boards";
import { authorizeSave, readSaveForm } from "./save-request";

export async function readActivityRequest(request: Request, id: string, idType: "uuid" | "number") {
  const authorized = await authorizeSave(request);
  if (authorized.response) return { response: authorized.response };
  const validId = idType === "uuid"
    ? isBoardId(id)
    : /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id));
  if (!validId) return { response: new Response("Invalid identifier", { status: 400 }) };
  const body = await readSaveForm(request);
  if (body.response) return { response: body.response };
  return { actor: authorized.actor, locale: authorized.locale, form: body.form };
}
