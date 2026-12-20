import { isBoardId } from "@/lib/todos/boards";
import { postTrackedSave } from "./client-request";
import type { RecoverySnapshot, SaveOutcome } from "./operation-owner";

export type TodoComposerDraft = {
  kind: "todo-composer";
  todo: string;
  mode: "comment" | "todo" | "note";
  text: string;
};

export function todoComposerDraft(snapshot: RecoverySnapshot | undefined): TodoComposerDraft | null {
  if (!snapshot || snapshot.kind !== "todo-composer" || !isBoardId(snapshot.todo)
    || (snapshot.mode !== "comment" && snapshot.mode !== "todo" && snapshot.mode !== "note")
    || typeof snapshot.text !== "string") return null;
  return { kind: "todo-composer", todo: snapshot.todo, mode: snapshot.mode, text: snapshot.text };
}

export async function saveTodoComposer(
  draft: TodoComposerDraft, token: string, locale: string, errors: { authentication: string; rejected: string },
): Promise<SaveOutcome<void>> {
  const body = new FormData();
  if (draft.mode === "comment") body.set("body", draft.text);
  else {
    body.set("title", draft.text);
    body.set("kind", draft.mode);
  }
  const path = `/api/form-saves/todos/${draft.todo}/${draft.mode === "comment" ? "comments" : "subtasks"}`;
  const response = await postTrackedSave(path, token, locale, body);
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || Array.isArray(result)) return { status: "unknown" };
  if ("error" in result) return typeof result.error === "string" ? { status: "failed", error: result.error } : { status: "unknown" };
  return { status: "succeeded", value: undefined };
}
