import { postTrackedSave } from "./client-request";
import type { SaveOutcome } from "./operation-owner";

export const pinScope = (id: string) => `todo-pin:${id}`;

/** Pins or unpins a note as a tracked save, which does not make other actions wait for it as a server action would. */
export async function sendPin(
  id: string,
  pinned: boolean,
  board: string | null,
  token: string,
  locale: string,
  errors: { authentication: string; rejected: string },
): Promise<SaveOutcome<void>> {
  const body = new FormData();
  body.set("pinned", String(pinned));
  body.set("board", board ?? "");
  const response = await postTrackedSave(`/api/form-saves/todos/${id}/pin`, token, locale, body);
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  return { status: "succeeded", value: undefined };
}
