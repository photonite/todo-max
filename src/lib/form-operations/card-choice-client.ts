import { postTrackedSave } from "./client-request";
import type { SaveOutcome } from "./operation-owner";

/**
 * The board to take a person's cards to: the one they picked, or one made now with the name they typed. Making it is its own save,
 * so a refusal (a taken name, too many boards) shows before anything is left or deleted.
 */
export async function boardForCards(
  value: { choice: string; board: string; name: string },
  token: string,
  locale: string,
  errors: { authentication: string; rejected: string },
  // The board made for this choice, kept so a retry after an uncertain leave or delete does not make a second one.
  made: { current: string | null },
): Promise<SaveOutcome<string | null>> {
  if (value.choice !== "board") return { status: "succeeded", value: null };
  if (value.board !== "new") return { status: "succeeded", value: value.board };
  if (made.current) return { status: "succeeded", value: made.current };
  const body = new FormData();
  body.set("name", value.name);
  const response = await postTrackedSave("/api/form-saves/boards", token, locale, body);
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  const result: unknown = await response.json().catch(() => null);
  if (!result || typeof result !== "object") return { status: "unknown" };
  if ("error" in result && typeof result.error === "string") return { status: "failed", error: result.error };
  if ("id" in result && typeof result.id === "string") {
    made.current = result.id;
    return { status: "succeeded", value: result.id };
  }
  return { status: "unknown" };
}
