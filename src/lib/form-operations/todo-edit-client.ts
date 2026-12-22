import { postTrackedSave } from "./client-request";
import type { SaveOutcome } from "./operation-owner";

export type TodoEdit = {
  title: string;
  description: string;
  dueDate: string;
  /** The description and version the edit started from, so that someone else's newer one is not overwritten. */
  baseVersion: number;
  baseDescription: string;
  /** Saves just this field. */
  only?: "title" | "description" | "dueDate";
};
export type DescriptionConflict = { version: number; description: string; error: string };

/** One tracked save of a card's text. Another person's newer description comes back through `onConflict`. */
export async function saveTodoEdit(
  id: string, edit: TodoEdit, token: string, locale: string,
  errors: { authentication: string; rejected: string }, onConflict: (conflict: DescriptionConflict) => void,
): Promise<SaveOutcome<void>> {
  const body = new FormData();
  body.set("title", edit.title);
  body.set("description", edit.description);
  body.set("dueDate", edit.dueDate);
  body.set("baseVersion", String(edit.baseVersion));
  body.set("baseDescription", edit.baseDescription);
  if (edit.only) body.set("only", edit.only);
  const response = await postTrackedSave(`/api/form-saves/todos/${id}/edit`, token, locale, body);
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  const result: unknown = await response.json();
  if (!result || typeof result !== "object") return { status: "unknown" };
  if ("error" in result && typeof result.error === "string") {
    const c = "conflict" in result ? result.conflict : null;
    if (c && typeof c === "object" && "version" in c && typeof c.version === "number" && "description" in c && typeof c.description === "string") {
      onConflict({ version: c.version, description: c.description, error: result.error });
    }
    return { status: "failed", error: result.error };
  }
  if ("saved" in result && typeof result.saved === "number") return { status: "succeeded", value: undefined };
  return { status: "unknown" };
}
