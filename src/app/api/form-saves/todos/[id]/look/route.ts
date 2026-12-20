import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { setLookMutation } from "@/lib/todos/look-mutations";
import { isColor, isPaper } from "@/lib/todos/notes";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const setting = input.form.get("setting");
  const value = input.form.get("value");
  if (typeof value !== "string") return new Response("Invalid note style", { status: 400 });
  const look = setting === "color" && isColor(value) ? { color: value }
    : setting === "paper" && isPaper(value) ? { paper: value }
    : null;
  if (!look) return new Response("Invalid note style", { status: 400 });
  await setLookMutation(id, look, input.actor);
  return Response.json({});
}
