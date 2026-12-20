import { translatorFor } from "@/i18n/translate";
import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { editCommentMutation } from "@/lib/todos/activity-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "number");
  if (input.response) return input.response;
  const body = input.form.get("body");
  if (typeof body !== "string") return new Response("Invalid form data", { status: 400 });
  const result = await editCommentMutation(Number(id), body, input.actor, translatorFor(input.locale, "errors"));
  if (result.uncertain) return new Response("Save outcome unknown", { status: 503 });
  return Response.json(result);
}
