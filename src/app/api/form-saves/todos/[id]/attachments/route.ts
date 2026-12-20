import { translatorFor } from "@/i18n/translate";
import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { addAttachmentMutation } from "@/lib/todos/activity-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const name = input.form.get("name");
  const address = input.form.get("address");
  if (typeof name !== "string" || typeof address !== "string") return new Response("Invalid form data", { status: 400 });
  const result = await addAttachmentMutation(id, name, address, input.actor, translatorFor(input.locale, "errors"));
  if (result.uncertain) return new Response("Save outcome unknown", { status: 503 });
  return Response.json(result);
}
