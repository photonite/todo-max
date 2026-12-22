import { authorizeSave } from "@/lib/form-operations/save-request";
import { markAllNotificationsReadMutation } from "@/lib/todos/account-preference-mutations";

export async function POST(request: Request) {
  const authorized = await authorizeSave(request);
  if (authorized.response) return authorized.response;
  await markAllNotificationsReadMutation(authorized.actor);
  return Response.json({});
}
