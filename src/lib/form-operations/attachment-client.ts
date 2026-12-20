import { isBoardId } from "@/lib/todos/boards";
import { postTrackedSave } from "./client-request";
import type { RecoverySnapshot, SaveOutcome } from "./operation-owner";

export type AttachmentDraft = { kind: "attachment"; todo: string; name: string; url: string };

export function attachmentDraft(snapshot: RecoverySnapshot | undefined): AttachmentDraft | null {
  if (!snapshot || snapshot.kind !== "attachment" || !isBoardId(snapshot.todo)
    || typeof snapshot.name !== "string" || typeof snapshot.url !== "string") return null;
  return { kind: "attachment", todo: snapshot.todo, name: snapshot.name, url: snapshot.url };
}

export async function saveAttachment(
  draft: AttachmentDraft, token: string, locale: string, errors: { authentication: string; rejected: string },
): Promise<SaveOutcome<void>> {
  const body = new FormData();
  body.set("name", draft.name);
  body.set("address", draft.url);
  const response = await postTrackedSave(`/api/form-saves/todos/${draft.todo}/attachments`, token, locale, body);
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || Array.isArray(result)) return { status: "unknown" };
  if ("error" in result) return typeof result.error === "string" ? { status: "failed", error: result.error } : { status: "unknown" };
  return { status: "succeeded", value: undefined };
}
