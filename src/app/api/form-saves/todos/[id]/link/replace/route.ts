import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { replaceTodoLinkMutation } from "@/lib/todos/share-link-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  return Response.json({ path: await replaceTodoLinkMutation(id, input.actor) });
}
