import { authorizeSave, readSaveForm } from "@/lib/form-operations/save-request";
import { arrangeNotesMutation } from "@/lib/todos/arrange-mutation";
import { isBoardId } from "@/lib/todos/boards";

export async function POST(request: Request) {
  const authorized = await authorizeSave(request);
  if (authorized.response) return authorized.response;
  const body = await readSaveForm(request);
  if (body.response) return body.response;
  const ids = body.form.get("ids");
  const board = body.form.get("board");
  const guest = body.form.get("guest");
  const changeId = body.form.get("changeId");
  const changePinned = body.form.get("changePinned");
  if (typeof ids !== "string" || (board !== "" && !isBoardId(board)) || (guest !== "true" && guest !== "false")
    || (changeId !== null && typeof changeId !== "string") || (changePinned !== null && changePinned !== "true" && changePinned !== "false")) {
    return new Response("Invalid arrangement", { status: 400 });
  }
  let list: unknown;
  try { list = JSON.parse(ids); } catch { return new Response("Invalid arrangement", { status: 400 }); }
  if (!Array.isArray(list)) return new Response("Invalid arrangement", { status: 400 });
  try {
    await arrangeNotesMutation(
      list as string[],
      changeId ? { id: changeId, pinned: changePinned === "true" } : undefined,
      board === "" ? null : board,
      guest === "true",
      authorized.actor,
    );
  } catch {
    return new Response("Couldn't save that order", { status: 400 });
  }
  return Response.json({});
}
