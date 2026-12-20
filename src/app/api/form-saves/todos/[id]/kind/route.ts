import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { isKind } from "@/lib/todos/kinds";
import { setKindMutation } from "@/lib/todos/activity-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const kind = input.form.get("kind");
  if (typeof kind !== "string" || !isKind(kind)) return new Response("Invalid kind", { status: 400 });
  await setKindMutation(id, kind, input.actor);
  return Response.json({});
}
