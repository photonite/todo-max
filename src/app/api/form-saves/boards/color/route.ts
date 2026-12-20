import { readBoardSetting } from "@/lib/form-operations/board-setting";
import { recolorBoardMutation } from "@/lib/todos/board-mutations";
import { isColor } from "@/lib/todos/notes";

export async function POST(request: Request) {
  const setting = await readBoardSetting(request);
  if (setting.response) return setting.response;
  if (!isColor(setting.value)) return new Response("Invalid color", { status: 400 });
  await recolorBoardMutation(setting.board, setting.value, setting.actor);
  return Response.json({});
}
