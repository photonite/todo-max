import { readInvitationRequest } from "@/lib/form-operations/invitation-request";
import { acceptShareMutation } from "@/lib/todos/invitation-response-mutations";

export async function POST(request: Request) {
  const input = await readInvitationRequest(request);
  if (input.response) return input.response;
  return Response.json({ destination: await acceptShareMutation(input.token, input.actor) });
}
