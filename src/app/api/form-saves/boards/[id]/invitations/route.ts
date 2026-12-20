import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { inviteBoardMemberMutation } from "@/lib/todos/shared-board-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const email = input.form.get("email");
  if (typeof email !== "string") return new Response("Invalid form data", { status: 400 });
  return Response.json(await inviteBoardMemberMutation(id, email, input.actor));
}
