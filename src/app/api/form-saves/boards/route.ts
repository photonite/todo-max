import { translatorFor } from "@/i18n/translate";
import { authorizeSave, readSaveForm } from "@/lib/form-operations/save-request";
import { addBoardMutation } from "@/lib/todos/board-mutations";

export async function POST(request: Request) {
  const authorized = await authorizeSave(request);
  if (authorized.response) return authorized.response;
  const body = await readSaveForm(request);
  if (body.response) return body.response;
  const name = body.form.get("name");
  if (typeof name !== "string") return new Response("Invalid board", { status: 400 });
  const id = body.form.get("id");
  const color = body.form.get("color");
  const surface = body.form.get("surface");
  const tint = body.form.get("tint");
  const style = {
    ...(typeof color === "string" && { color }),
    ...(typeof surface === "string" && { surface }),
    ...(typeof tint === "string" && { tint }),
  };
  const result = await addBoardMutation(name, style, authorized.actor, translatorFor(authorized.locale, "errors"), translatorFor(authorized.locale, "boards"), typeof id === "string" ? id : undefined);
  if (result.uncertain) return new Response("Save outcome unknown", { status: 503 });
  return Response.json(result);
}
