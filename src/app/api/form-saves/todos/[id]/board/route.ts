import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { isBoardId } from "@/lib/todos/boards";
import { placeTodoMutation, type Place } from "@/lib/todos/board-mutations";

// A place is "focus", a board id, or empty for none; Unsorted is only the absence of places.
const place = (value: FormDataEntryValue | null): Place | undefined =>
  value === "" ? null : value === "focus" || isBoardId(value) ? (value as string) : undefined;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const from = place(input.form.get("from"));
  const to = place(input.form.get("to"));
  if (from === undefined || to === undefined) return new Response("Invalid board", { status: 400 });
  await placeTodoMutation(id, from, to, input.actor);
  return Response.json({});
}
