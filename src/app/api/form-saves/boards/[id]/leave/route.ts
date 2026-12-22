import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { afterDeparture } from "@/lib/todos/boards";
import { leaveBoardMutation, LEAVE_CHOICES, type LeaveChoice } from "@/lib/todos/member-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  // No choice means leaving the cards where they are.
  const choice = String(input.form.get("choice") || "keep") as LeaveChoice;
  const board = String(input.form.get("board") || "") || null;
  if (!LEAVE_CHOICES.includes(choice)) return new Response("Invalid choice", { status: 400 });
  try {
    await leaveBoardMutation(id, choice, board, input.actor);
    return Response.json({ destination: input.form.get("choice") ? afterDeparture(choice, board) : "/" });
  } catch (error) {
    console.error(`Board departure failed: ${error instanceof Error ? error.message : error} ${JSON.stringify({ id, choice, board })}`);
    return new Response("Save outcome unknown", { status: 503 });
  }
}
