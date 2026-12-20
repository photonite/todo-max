import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { setBoardSharingMutation } from "@/lib/todos/shared-board-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const setting = input.form.get("setting");
  const value = input.form.get("value");
  if ((setting !== "order" && setting !== "styling") || (value !== "true" && value !== "false")) {
    return new Response("Invalid board setting", { status: 400 });
  }
  await setBoardSharingMutation(id, { [setting]: value === "true" }, input.actor);
  return Response.json({});
}
