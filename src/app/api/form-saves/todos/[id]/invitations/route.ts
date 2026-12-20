import { translatorFor } from "@/i18n/translate";
import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { invitePeopleMutation } from "@/lib/todos/invite-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  return Response.json(await invitePeopleMutation(id, input.form, input.actor, translatorFor(input.locale, "errors")));
}
