import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { declineInvitationMutation } from "@/lib/todos/invitation-response-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  await declineInvitationMutation("board", id, input.actor);
  return Response.json({});
}
