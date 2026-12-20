import { translatorFor } from "@/i18n/translate";
import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { inviteAndAssignMutation } from "@/lib/todos/invite-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const email = input.form.get("email");
  if (typeof email !== "string") return new Response("Invalid form data", { status: 400 });
  return Response.json(await inviteAndAssignMutation(id, email, input.actor, translatorFor(input.locale, "errors")));
}
