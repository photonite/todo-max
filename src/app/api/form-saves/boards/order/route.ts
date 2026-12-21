import { authorizeSave, readSaveForm } from "@/lib/form-operations/save-request";
import { arrangeBoardsMutation } from "@/lib/todos/board-mutations";

export async function POST(request: Request) {
  const authorized = await authorizeSave(request);
  if (authorized.response) return authorized.response;
  const body = await readSaveForm(request);
  if (body.response) return body.response;
  const ids = body.form.get("ids");
  if (typeof ids !== "string") return new Response("Invalid board order", { status: 400 });
  let list: unknown;
  try { list = JSON.parse(ids); } catch { return new Response("Invalid board order", { status: 400 }); }
  if (!Array.isArray(list)) return new Response("Invalid board order", { status: 400 });
  try {
    await arrangeBoardsMutation(list as string[], authorized.actor);
  } catch {
    return new Response("Couldn't move the board", { status: 400 });
  }
  return Response.json({});
}
