import { readInvitationRequest } from "@/lib/form-operations/invitation-request";
import { declineBoardShareMutation } from "@/lib/todos/invitation-response-mutations";

export async function POST(request: Request) {
  const input = await readInvitationRequest(request);
  if (input.response) return input.response;
  return Response.json({ destination: await declineBoardShareMutation(input.token, input.actor) });
}
