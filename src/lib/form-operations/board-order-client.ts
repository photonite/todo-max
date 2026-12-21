import { postTrackedSave } from "./client-request";
import type { SaveOutcome } from "./operation-owner";

export const boardOrderScope = "board-order";

/** Saves the order of the person's own boards as a tracked save, so rapid drags stay in order and never block the screen. */
export async function sendBoardOrder(
  ids: readonly string[],
  token: string,
  locale: string,
  errors: { authentication: string; rejected: string },
): Promise<SaveOutcome<void>> {
  const body = new FormData();
  body.set("ids", JSON.stringify(ids));
  const response = await postTrackedSave("/api/form-saves/boards/order", token, locale, body);
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  return { status: "succeeded", value: undefined };
}
