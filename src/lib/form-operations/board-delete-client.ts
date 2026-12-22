import { boardForCards } from "./card-choice-client";
import { postTrackedSave } from "./client-request";
import type { SaveOutcome } from "./operation-owner";

export const boardDeleteScope = (id: string) => `board-delete:${id}`;

/** Deletes a personal or shared board as a tracked save and returns the destination URL to open next. */
export async function sendBoardDelete(
  id: string,
  shared: boolean,
  choice: { choice: string; board: string; name: string } | null,
  token: string,
  locale: string,
  errors: { authentication: string; rejected: string },
  made: { current: string | null } = { current: null },
): Promise<SaveOutcome<string>> {
  const path = shared ? `/api/form-saves/boards/${id}/delete-shared` : `/api/form-saves/boards/${id}/delete`;
  // For a shared board, what to do with the deleter's own cards on it.
  const body = new FormData();
  if (shared && choice) {
    const board = await boardForCards(choice, token, locale, errors, made);
    if (board.status !== "succeeded") return board;
    body.set("choice", choice.choice);
    if (board.value) body.set("board", board.value);
  }
  const response = await postTrackedSave(path, token, locale, body);
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  const result: unknown = await response.json().catch(() => null);
  if (!result || typeof result !== "object" || !("destination" in result) || typeof result.destination !== "string") return { status: "unknown" };
  return { status: "succeeded", value: result.destination };
}
