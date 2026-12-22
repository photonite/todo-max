import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { isBoardId } from "@/lib/todos/boards";
import { moveTodoToBoardMutation } from "@/lib/todos/board-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const board = input.form.get("board");
  if (typeof board !== "string" || (board !== "" && !isBoardId(board))) return new Response("Invalid board", { status: 400 });
  await moveTodoToBoardMutation(id, board === "" ? null : board, input.actor);
  return Response.json({});
}
