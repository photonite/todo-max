import { postTrackedSave } from "./client-request";
import type { SaveOutcome } from "./operation-owner";

export type Departure = "delete" | "leave";

/** The operation's scope, so a delete or leave of one note is told apart from its other saves. */
export const departureScope = (kind: Departure, id: string) => `todo-${kind}:${id}`;

/**
 * Deletes a todo, or leaves one that is someone else's, from the board. `keepalive` lets the request outlive a page that is closing.
 * The caller stays where they are: the destination in the answer is not followed.
 */
export async function sendDeparture(
  kind: Departure, id: string, token: string, locale: string, errors: { authentication: string; rejected: string }, keepalive = false,
): Promise<SaveOutcome<void>> {
  const response = await postTrackedSave(`/api/form-saves/todos/${id}/${kind}`, token, locale, new FormData(), { keepalive });
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  return { status: "succeeded", value: undefined };
}

/** Deletes or leaves a todo and reads the destination URL to navigate to once saved. */
export async function sendDepartureDestination(
  kind: Departure, id: string, token: string, locale: string, errors: { authentication: string; rejected: string },
): Promise<SaveOutcome<string>> {
  const response = await postTrackedSave(`/api/form-saves/todos/${id}/${kind}`, token, locale, new FormData());
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  const result: unknown = await response.json().catch(() => null);
  if (!result || typeof result !== "object" || !("destination" in result) || typeof result.destination !== "string") return { status: "unknown" };
  return { status: "succeeded", value: result.destination };
}
