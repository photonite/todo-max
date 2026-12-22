import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { afterDeparture } from "@/lib/todos/boards";
import { deleteSharedBoardMutation, DELETE_CHOICES, type DeleteChoice } from "@/lib/todos/departure-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  // No choice means leaving the cards with no board.
  const choice = String(input.form.get("choice") || "unsorted") as DeleteChoice;
  const board = String(input.form.get("board") || "") || null;
  if (!DELETE_CHOICES.includes(choice)) return new Response("Invalid choice", { status: 400 });
  await deleteSharedBoardMutation(id, choice, board, input.actor);
  return Response.json({ destination: input.form.get("choice") ? afterDeparture(choice, board) : "/" });
}
