import { postTrackedSave } from "./client-request";
import type { SaveOutcome } from "./operation-owner";

export type Arrangement = { ids: readonly string[]; change?: { id: string; pinned: boolean }; board: string | null; guest: boolean };

/** One line per board and person, so arrangements are sent in the order they were made. */
export const arrangeOrder = (board: string | null) => `board:${board ?? "default"}:arrange`;

/** Sends an arrangement as a tracked save, which does not make navigation or other actions wait for it, as a server action would. */
export async function sendArrangement(
  arrangement: Arrangement,
  token: string,
  locale: string,
  errors: { authentication: string; rejected: string },
): Promise<SaveOutcome<void>> {
  const body = new FormData();
  body.set("ids", JSON.stringify(arrangement.ids));
  body.set("board", arrangement.board ?? "");
  body.set("guest", String(arrangement.guest));
  if (arrangement.change) {
    body.set("changeId", arrangement.change.id);
    body.set("changePinned", String(arrangement.change.pinned));
  }
  const response = await postTrackedSave("/api/form-saves/boards/arrange", token, locale, body);
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  return { status: "succeeded", value: undefined };
}
