import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { shareBoardMutation } from "@/lib/todos/shared-board-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  await shareBoardMutation(id, input.actor);
  return Response.json({});
}
