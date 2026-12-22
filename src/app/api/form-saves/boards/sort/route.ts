import { authorizeSave, readSaveForm } from "@/lib/form-operations/save-request";
import { isBoardId, UNSORTED } from "@/lib/todos/boards";
import { setBoardSortMutation } from "@/lib/todos/board-mutations";
import { isSort } from "@/lib/todos/order";

export async function POST(request: Request) {
  const authorized = await authorizeSave(request);
  if (authorized.response) return authorized.response;
  const body = await readSaveForm(request);
  if (body.response) return body.response;
  const sort = body.form.get("sort");
  const board = body.form.get("board");
  const guest = body.form.get("guest");
  if (typeof sort !== "string" || !isSort(sort) || (board !== "" && board !== UNSORTED && !isBoardId(board)) || (guest !== "true" && guest !== "false")) {
    return new Response("Invalid board sort", { status: 400 });
  }
  await setBoardSortMutation(sort, board === "" ? null : board, guest === "true", authorized.actor);
  return Response.json({});
}
