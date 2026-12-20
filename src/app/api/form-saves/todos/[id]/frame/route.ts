import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { isBoardId } from "@/lib/todos/boards";
import { setFrameMutation } from "@/lib/todos/look-mutations";
import { isFrame } from "@/lib/todos/notes";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const value = input.form.get("value");
  const board = input.form.get("board");
  if (typeof value !== "string" || (value !== "" && !isFrame(value))
    || typeof board !== "string" || (board !== "" && !isBoardId(board))) {
    return new Response("Invalid note style", { status: 400 });
  }
  await setFrameMutation(id, value || null, board || null, input.actor);
  return Response.json({});
}
