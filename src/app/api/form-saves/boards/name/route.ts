import { translatorFor } from "@/i18n/translate";
import { readBoardSetting } from "@/lib/form-operations/board-setting";
import { renameBoardMutation } from "@/lib/todos/board-mutations";

export async function POST(request: Request) {
  const setting = await readBoardSetting(request);
  if (setting.response) return setting.response;
  const result = await renameBoardMutation(setting.board, setting.value, setting.actor, translatorFor(setting.locale, "errors"), translatorFor(setting.locale, "boards"));
  if (result.uncertain) return new Response("Save outcome unknown", { status: 503 });
  return Response.json(result);
}
