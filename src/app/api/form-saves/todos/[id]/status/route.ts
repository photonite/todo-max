import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { isStatus, setStatusMutation } from "@/lib/todos/activity-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const status = input.form.get("status");
  if (!isStatus(status)) return new Response("Invalid status", { status: 400 });
  await setStatusMutation(id, status, input.actor);
  return Response.json({});
}
