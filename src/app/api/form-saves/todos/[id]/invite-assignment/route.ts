import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { isBoardId } from "@/lib/todos/boards";
import { setInviteAssignedMutation } from "@/lib/todos/invite-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const invite = input.form.get("invite");
  const assigned = input.form.get("assigned");
  if (typeof invite !== "string" || !isBoardId(invite) || (assigned !== "true" && assigned !== "false")) {
    return new Response("Invalid assignment", { status: 400 });
  }
  await setInviteAssignedMutation(id, invite, assigned === "true", input.actor);
  return Response.json({});
}
