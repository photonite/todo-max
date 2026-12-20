import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { acceptBoardInvitationMutation } from "@/lib/todos/invitation-response-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  return Response.json({ destination: await acceptBoardInvitationMutation(id, input.actor) });
}
