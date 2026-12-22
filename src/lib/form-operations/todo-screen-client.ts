import type { Kind } from "@/lib/todos/kinds";
import { postTrackedSave } from "./client-request";
import type { SaveOutcome } from "./operation-owner";

type Errors = { authentication: string; rejected: string };

async function post(path: string, body: FormData, token: string, locale: string, errors: Errors): Promise<SaveOutcome<void>> {
  const response = await postTrackedSave(path, token, locale, body);
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  return { status: "succeeded", value: undefined };
}

export const kindScope = (id: string) => `todo-kind:${id}`;
/** Each board a card is put on or taken off has its own order, so one unsure answer does not hold up the others. */
export const moveBoardScope = (id: string, place: string) => `todo-board:${id}:${place}`;
export const boardCardScope = (boardId: string, todoId: string) => `board-card:${boardId}:${todoId}`;

/** Changes a card between todo and note as a tracked save, so the screen stays usable while it saves. */
export async function sendKind(id: string, kind: Kind, token: string, locale: string, errors: Errors): Promise<SaveOutcome<void>> {
  const body = new FormData();
  body.set("kind", kind);
  return post(`/api/form-saves/todos/${id}/kind`, body, token, locale, errors);
}

/** Takes a card off one of the viewer's places and puts it on another ("focus", a board id, or null for none) as a tracked save. */
export async function sendPlace(id: string, from: string | null, to: string | null, token: string, locale: string, errors: Errors): Promise<SaveOutcome<void>> {
  const body = new FormData();
  body.set("from", from ?? "");
  body.set("to", to ?? "");
  return post(`/api/form-saves/todos/${id}/board`, body, token, locale, errors);
}

/** Adds or removes a card on a shared board as a tracked save. */
export async function sendBoardCard(
  boardId: string,
  todoId: string,
  action: "add" | "remove",
  token: string,
  locale: string,
  errors: Errors,
): Promise<SaveOutcome<void>> {
  const body = new FormData();
  body.set("todoId", todoId);
  return post(`/api/form-saves/boards/${boardId}/cards/${action}`, body, token, locale, errors);
}
