import { isBoardId, isSurface, isTint } from "@/lib/todos/boards";
import { isColor } from "@/lib/todos/notes";
import { postTrackedSave } from "./client-request";
import type { RecoverySnapshot, SaveOutcome } from "./operation-owner";

export type BoardSettingDraft = {
  kind: "board-setting";
  board: string;
  shared: "true" | "false";
  setting: "name" | "color" | "surface" | "tint";
  value: string;
};

export function boardSettingDraft(snapshot: RecoverySnapshot | undefined): BoardSettingDraft | null {
  if (!snapshot || snapshot.kind !== "board-setting"
    || typeof snapshot.board !== "string" || (snapshot.board !== "" && !isBoardId(snapshot.board))
    || (snapshot.shared !== "true" && snapshot.shared !== "false")
    || (snapshot.shared === "true" && !isBoardId(snapshot.board))
    || typeof snapshot.value !== "string") return null;
  const { setting, value } = snapshot;
  if (!(setting === "name" && value.trim())
    && !(setting === "color" && isColor(value))
    && !(setting === "surface" && isSurface(value))
    && !(setting === "tint" && isTint(value))) return null;
  if (setting !== "name" && setting !== "color" && setting !== "surface" && setting !== "tint") return null;
  return { kind: "board-setting", board: snapshot.board, shared: snapshot.shared, setting, value };
}

export function boardSettingOrder(draft: BoardSettingDraft) {
  return `board:${draft.board || "default"}:${draft.setting}`;
}

export async function saveBoardSetting(
  draft: BoardSettingDraft,
  token: string,
  locale: string,
  errors: { authentication: string; rejected: string },
): Promise<SaveOutcome<void>> {
  const body = new FormData();
  body.set("value", draft.value);
  let path: string;
  if (draft.shared === "true") {
    body.set("setting", draft.setting);
    path = `/api/form-saves/boards/${draft.board}/shared-setting`;
  } else {
    body.set("board", draft.board);
    path = `/api/form-saves/boards/${draft.setting}`;
  }
  const response = await postTrackedSave(path, token, locale, body);
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || Array.isArray(result)) return { status: "unknown" };
  if ("error" in result) return typeof result.error === "string" ? { status: "failed", error: result.error } : { status: "unknown" };
  return { status: "succeeded", value: undefined };
}
