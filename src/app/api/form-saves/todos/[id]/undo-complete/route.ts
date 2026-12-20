import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { undoCompleteMutation } from "@/lib/todos/activity-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  return Response.json({ undone: await undoCompleteMutation(id, input.actor) });
}
