import { postTrackedSave } from "./client-request";
import type { SaveOutcome } from "./operation-owner";

export async function saveBoardLink(
  boardId: string,
  shareFirst: boolean,
  token: string,
  locale: string,
  active: () => boolean,
  accountCurrent: () => boolean,
  errors: { authentication: string; rejected: string; unavailable: string },
  onShared?: () => void,
): Promise<SaveOutcome<string | undefined>> {
  if (shareFirst) {
    const response = await postTrackedSave(`/api/form-saves/boards/${boardId}/share`, token, locale, new FormData());
    if (response.status === 401) return { status: "failed", error: errors.authentication };
    if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
    if (!response.ok) return { status: "unknown" };
    if (!accountCurrent()) return { status: "failed", error: errors.authentication };
    onShared?.();
  }
  if (!accountCurrent()) return { status: "failed", error: errors.authentication };
  const response = await postTrackedSave(`/api/form-saves/boards/${boardId}/link/replace`, token, locale, new FormData());
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || !("path" in result) || typeof result.path !== "string"
    || !/^\/board-invite\/[A-Za-z0-9_-]+$/.test(result.path)) return { status: "unknown" };
  if (!active()) return { status: "succeeded", value: undefined, notice: errors.unavailable };
  return { status: "succeeded", value: result.path };
}
