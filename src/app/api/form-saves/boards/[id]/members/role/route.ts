import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { isBoardId } from "@/lib/todos/boards";
import { setBoardMemberRoleMutation } from "@/lib/todos/member-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const user = input.form.get("user");
  const role = input.form.get("role");
  if (!isBoardId(user) || (role !== "member" && role !== "admin")) return new Response("Invalid member", { status: 400 });
  await setBoardMemberRoleMutation(id, user, role, input.actor);
  return Response.json({});
}
