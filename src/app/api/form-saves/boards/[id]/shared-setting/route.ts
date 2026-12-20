import { readActivityRequest } from "@/lib/form-operations/activity-request";
import { BOARD_NAME_MAX, isSurface, isTint, nameLength } from "@/lib/todos/boards";
import { isColor } from "@/lib/todos/notes";
import { updateSharedBoardMutation } from "@/lib/todos/shared-board-mutations";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const input = await readActivityRequest(request, id, "uuid");
  if (input.response) return input.response;
  const setting = input.form.get("setting");
  const value = input.form.get("value");
  if (typeof value !== "string") return new Response("Invalid board setting", { status: 400 });
  const change = setting === "name" && value.trim() && nameLength(value.trim()) <= BOARD_NAME_MAX ? { name: value }
    : setting === "color" && isColor(value) ? { color: value }
    : setting === "surface" && isSurface(value) ? { surface: value }
    : setting === "tint" && isTint(value) ? { tint: value }
    : null;
  if (!change) return new Response("Invalid board setting", { status: 400 });
  await updateSharedBoardMutation(id, change, input.actor);
  return Response.json({});
}
