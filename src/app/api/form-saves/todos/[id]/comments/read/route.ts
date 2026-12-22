import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { markCommentsReadMutation } from "@/lib/todos/account-preference-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  await markCommentsReadMutation(id, input.actor);
  return Response.json({});
}
