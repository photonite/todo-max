import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { isBoardId } from "@/lib/todos/boards";
import { setAssignedMutation } from "@/lib/todos/invite-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const user = input.form.get("user");
  const assigned = input.form.get("assigned");
  if (typeof user !== "string" || !isBoardId(user) || (assigned !== "true" && assigned !== "false")) {
    return new Response("Invalid assignment", { status: 400 });
  }
  await setAssignedMutation(id, user, assigned === "true", input.actor);
  return Response.json({});
}
