import { isBoardId } from "@/lib/todos/boards";
import { authorizeSave, readSaveForm } from "./save-request";

export async function readBoardSetting(request: Request) {
  const authorized = await authorizeSave(request);
  if (authorized.response) return { response: authorized.response };
  const body = await readSaveForm(request);
  if (body.response) return { response: body.response };
  const board = body.form.get("board");
  const value = body.form.get("value");
  if (typeof board !== "string" || (board !== "" && !isBoardId(board)) || typeof value !== "string") {
    return { response: new Response("Invalid board setting", { status: 400 }) };
  }
  return { actor: authorized.actor, locale: authorized.locale, board: board || null, value };
}
