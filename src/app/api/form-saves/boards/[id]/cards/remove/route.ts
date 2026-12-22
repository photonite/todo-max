import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { isBoardId } from "@/lib/todos/boards";
import { removeBoardCardMutation } from "@/lib/todos/shared-board-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const todoId = input.form.get("todoId");
  if (typeof todoId !== "string" || !isBoardId(todoId)) return new Response("Invalid card", { status: 400 });
  await removeBoardCardMutation(id, todoId, input.actor);
  return Response.json({});
}
