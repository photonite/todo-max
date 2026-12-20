import { readBoardSetting } from "@/lib/form-operations/board-setting";
import { setBoardSurfaceMutation } from "@/lib/todos/board-mutations";
import { isSurface } from "@/lib/todos/boards";

export async function POST(request: Request) {
  const setting = await readBoardSetting(request);
  if (setting.response) return setting.response;
  if (!isSurface(setting.value)) return new Response("Invalid surface", { status: 400 });
  await setBoardSurfaceMutation(setting.board, setting.value, setting.actor);
  return Response.json({});
}
