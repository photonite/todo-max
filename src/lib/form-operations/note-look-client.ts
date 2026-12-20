import { postTrackedSave } from "./client-request";
import type { SaveOutcome } from "./operation-owner";

export type NoteLookSetting = "color" | "paper" | "size" | "frame";

/** One choice of a note's look. `board` is where the size or frame is set, "" for none. */
export type NoteLookDraft = { todo: string; setting: NoteLookSetting; value: string; board: string };

/** Choices of one setting of one note are sent in the order they were made, so the last one wins. */
export function noteLookOrder(draft: Pick<NoteLookDraft, "todo" | "setting">) {
  return `todo:${draft.todo}:look:${draft.setting}`;
}

export async function saveNoteLook(
  draft: NoteLookDraft, token: string, locale: string, errors: { authentication: string; rejected: string },
): Promise<SaveOutcome<void>> {
  const body = new FormData();
  body.set("value", draft.value);
  const personal = draft.setting === "color" || draft.setting === "paper";
  if (personal) body.set("setting", draft.setting);
  else body.set("board", draft.board);
  const response = await postTrackedSave(`/api/form-saves/todos/${draft.todo}/${personal ? "look" : draft.setting}`, token, locale, body);
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || Array.isArray(result)) return { status: "unknown" };
  if ("error" in result) return typeof result.error === "string" ? { status: "failed", error: result.error } : { status: "unknown" };
  return { status: "succeeded", value: undefined };
}
