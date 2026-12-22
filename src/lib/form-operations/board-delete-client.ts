import { postTrackedSave } from "./client-request";
import type { SaveOutcome } from "./operation-owner";

export const boardDeleteScope = (id: string) => `board-delete:${id}`;

/** Deletes a personal or shared board as a tracked save and returns the destination URL to open next. */
export async function sendBoardDelete(
  id: string,
  shared: boolean,
  token: string,
  locale: string,
  errors: { authentication: string; rejected: string },
): Promise<SaveOutcome<string>> {
  const path = shared ? `/api/form-saves/boards/${id}/delete-shared` : `/api/form-saves/boards/${id}/delete`;
  const response = await postTrackedSave(path, token, locale, new FormData());
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  const result: unknown = await response.json().catch(() => null);
  if (!result || typeof result !== "object" || !("destination" in result) || typeof result.destination !== "string") return { status: "unknown" };
  return { status: "succeeded", value: result.destination };
}
