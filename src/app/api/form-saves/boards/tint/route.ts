import { readBoardSetting } from "@/lib/form-operations/board-setting";
import { setBoardTintMutation } from "@/lib/todos/board-mutations";
import { isTint } from "@/lib/todos/boards";

export async function POST(request: Request) {
  const setting = await readBoardSetting(request);
  if (setting.response) return setting.response;
  if (!isTint(setting.value)) return new Response("Invalid tint", { status: 400 });
  await setBoardTintMutation(setting.board, setting.value, setting.actor);
  return Response.json({});
}
