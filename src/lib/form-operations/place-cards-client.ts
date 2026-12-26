import { BATCH_LIMIT, type CardOutcome } from "@/lib/todos/boards";
import { postTrackedSave } from "./client-request";
import type { SaveOutcome } from "./operation-owner";

type Errors = { authentication: string; rejected: string };

/** One line for every batch placement, so batches and their undos reach the server in the order they were made. */
export const placeCardsOrder = "place-cards";

/**
 * Takes cards off one place and puts them on another ("focus", a board id, or null for none), in calls of at most
 * BATCH_LIMIT cards sent one after another, and gives back each card's outcome.
 */
export async function sendPlaceCards(ids: readonly string[], from: string | null, to: string | null, token: string, locale: string, errors: Errors): Promise<SaveOutcome<CardOutcome[]>> {
  const cards: CardOutcome[] = [];
  for (let start = 0; start < ids.length; start += BATCH_LIMIT) {
    const body = new FormData();
    body.set("ids", JSON.stringify(ids.slice(start, start + BATCH_LIMIT)));
    body.set("from", from ?? "");
    body.set("to", to ?? "");
    const response = await postTrackedSave("/api/form-saves/boards/place-cards", token, locale, body);
    // shortcut: a later call that fails drops the outcomes of the calls before it, so their cards cannot be undone; the board refresh still shows where they are.
    if (response.status === 401) return { status: "failed", error: errors.authentication };
    if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
    if (!response.ok) return { status: "unknown" };
    cards.push(...((await response.json()) as { cards: CardOutcome[] }).cards);
  }
  return { status: "succeeded", value: cards };
}
