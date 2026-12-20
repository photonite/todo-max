import { translatorFor } from "@/i18n/translate";
import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { addSubtaskMutation } from "@/lib/todos/activity-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const title = input.form.get("title");
  const kind = input.form.get("kind");
  if (typeof title !== "string" || typeof kind !== "string") return new Response("Invalid form data", { status: 400 });
  const result = await addSubtaskMutation(id, title, kind, input.actor, translatorFor(input.locale, "errors"));
  if (result.uncertain) return new Response("Save outcome unknown", { status: 503 });
  return Response.json(result);
}
