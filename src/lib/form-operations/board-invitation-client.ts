import { isBoardId } from "@/lib/todos/boards";
import { postTrackedSave } from "./client-request";
import type { RecoverySnapshot, SaveOutcome } from "./operation-owner";

export type BoardInvitationDraft = {
  kind: "board-invitation";
  board: string;
  email: string;
  shareFirst: "true" | "false";
};

export function boardInvitationDraft(snapshot: RecoverySnapshot | undefined): BoardInvitationDraft | null {
  if (!snapshot || snapshot.kind !== "board-invitation" || !isBoardId(snapshot.board)
    || typeof snapshot.email !== "string"
    || (snapshot.shareFirst !== "true" && snapshot.shareFirst !== "false")) return null;
  return { kind: "board-invitation", board: snapshot.board, email: snapshot.email, shareFirst: snapshot.shareFirst };
}

export async function saveBoardInvitation(
  draft: BoardInvitationDraft,
  token: string,
  locale: string,
  active: () => boolean,
  accountCurrent: () => boolean,
  errors: { authentication: string; rejected: string; invalid: string; exists: string; member: string; undelivered: string },
  onShared?: () => void,
): Promise<SaveOutcome<{ path?: string; sent: boolean }>> {
  if (draft.shareFirst === "true") {
    const response = await postTrackedSave(`/api/form-saves/boards/${draft.board}/share`, token, locale, new FormData());
    if (response.status === 401) return { status: "failed", error: errors.authentication };
    if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
    if (!response.ok) return { status: "unknown" };
    if (!accountCurrent()) return { status: "failed", error: errors.authentication };
    onShared?.();
  }
  if (!accountCurrent()) return { status: "failed", error: errors.authentication };
  const body = new FormData();
  body.set("email", draft.email);
  const response = await postTrackedSave(`/api/form-saves/boards/${draft.board}/invitations`, token, locale, body);
  if (response.status === 401) return { status: "failed", error: errors.authentication };
  if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
  if (!response.ok) return { status: "unknown" };
  const result: unknown = await response.json();
  if (!result || typeof result !== "object" || !("status" in result)) return { status: "unknown" };
  if (result.status === "invalid") return { status: "failed", error: errors.invalid };
  if (result.status === "exists") return { status: "failed", error: errors.exists };
  if (result.status === "member") return { status: "failed", error: errors.member };
  if (result.status !== "created" || !("path" in result) || typeof result.path !== "string"
    || !/^\/board-invite\/[A-Za-z0-9_-]+$/.test(result.path) || !("outcome" in result)
    || (result.outcome !== "sent" && result.outcome !== "failed" && result.outcome !== "limited")) {
    return { status: "unknown" };
  }
  const sent = result.outcome === "sent";
  if (!active()) return { status: "succeeded", value: { sent }, notice: sent ? undefined : errors.undelivered };
  return { status: "succeeded", value: { path: result.path, sent } };
}
