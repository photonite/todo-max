import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { setPinnedMutation } from "@/lib/todos/arrange-mutation";
import { isBoardId } from "@/lib/todos/boards";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const pinned = input.form.get("pinned");
  const board = input.form.get("board");
  if ((pinned !== "true" && pinned !== "false") || (board !== "" && !isBoardId(board))) return new Response("Invalid pin", { status: 400 });
  try {
    await setPinnedMutation(id, pinned === "true", board === "" ? null : board, input.actor);
  } catch {
    return new Response("Couldn't update the pin", { status: 400 });
  }
  return Response.json({});
}
