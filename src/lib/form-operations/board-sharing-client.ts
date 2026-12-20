import { isBoardId } from "@/lib/todos/boards";
import { postTrackedSave } from "./client-request";
import type { RecoverySnapshot, SaveOutcome } from "./operation-owner";

export type BoardSharingChoice = {
  kind: "board-sharing-choice";
  board: string;
  setting: "order" | "styling";
  value: "true" | "false";
};

export function boardSharingChoice(snapshot: RecoverySnapshot | undefined): BoardSharingChoice | null {
  if (!snapshot || snapshot.kind !== "board-sharing-choice" || !isBoardId(snapshot.board)
    || (snapshot.setting !== "order" && snapshot.setting !== "styling")
    || (snapshot.value !== "true" && snapshot.value !== "false")) return null;
  return { kind: "board-sharing-choice", board: snapshot.board, setting: snapshot.setting, value: snapshot.value };
}

export function boardSharingOrder(choice: BoardSharingChoice) {
  return `board:${choice.board}:sharing:${choice.setting}`;
}

export async function saveBoardSharing(
  choice: BoardSharingChoice, token: string, locale: string, errors: { authentication: string; rejected: string },
): Promise<SaveOutcome<void>> {
  const body = new FormData();
  body.set("setting", choice.setting);
  body.set("value", choice.value);
  const response = await postTrackedSave(`/api/form-saves/boards/${choice.board}/sharing`, token, locale, body);
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || Array.isArray(result)) return { status: "unknown" };
  return { status: "succeeded", value: undefined };
}
