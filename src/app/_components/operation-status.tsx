"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { directionOf } from "@/i18n/locales";
import { boardSettingDraft, boardSettingOrder, saveBoardSetting } from "@/lib/form-operations/board-setting-client";
import { attachmentDraft } from "@/lib/form-operations/attachment-client";
import { boardInvitationDraft } from "@/lib/form-operations/board-invitation-client";
import { boardSharingChoice, boardSharingOrder, saveBoardSharing } from "@/lib/form-operations/board-sharing-client";
import { editNoteDraft, newNoteDraft } from "@/lib/form-operations/note-draft";
import { todoComposerDraft } from "@/lib/form-operations/todo-composer-client";
import { AddBoardDialog, boardDraft } from "./board-flags";
import { AttachmentRecovery } from "./attachment-recovery";
import { BoardInvitationRecovery } from "./board-invitation-recovery";
import { EditNoteRecovery } from "./edit-note-recovery";
import { NewTodoDialog } from "./new-todo";
import { TodoComposerRecovery } from "./todo-composer-recovery";
import { CommentEditRecovery, commentEditDraft } from "./comment-edit-recovery";
import { useOperationOwner, useOperations } from "./operation-provider";

export function OperationStatus() {
  const t = useTranslations("formOperations");
  const locale = useLocale();
  const owner = useOperationOwner();
  const operations = useOperations();
  const router = useRouter();
  const retrying = useRef(new Set<number>());
  const [recovering, setRecovering] = useState<number>();
  const source = operations.find((operation) => operation.id === recovering && operation.status === "failed");
  const draft = boardDraft(source?.snapshot);
  const note = newNoteDraft(source?.snapshot);
  const editedNote = editNoteDraft(source?.snapshot);
  const boardInvitation = boardInvitationDraft(source?.snapshot);
  const composer = todoComposerDraft(source?.snapshot);
  const attachment = attachmentDraft(source?.snapshot);
  const commentEdit = commentEditDraft(source?.snapshot);
  const summary = operations.some((operation) => operation.status === "failed" || operation.status === "unknown" || operation.notice)
    ? "attention"
    : operations.some((operation) => operation.status === "pending") ? "pending" : "succeeded";

  function retry(id: number) {
    const operation = operations.find((entry) => entry.id === id && entry.status === "failed");
    const choice = boardSettingDraft(operation?.snapshot);
    const sharing = boardSharingChoice(operation?.snapshot);
    const snapshot = choice ?? sharing;
    const errors = { authentication: t("authenticationError"), rejected: t("retryFailed") };
    const send = choice ? (token: string) => saveBoardSetting(choice, token, locale, errors)
      : sharing ? (token: string) => saveBoardSharing(sharing, token, locale, errors) : undefined;
    if (!operation || !snapshot || !send || retrying.current.has(id)) return;
    retrying.current.add(id);
    const next = owner.start({
      scope: operation.scope,
      label: operation.label,
      snapshot,
      authenticationError: t("authenticationError"),
      order: choice ? boardSettingOrder(choice) : sharing ? boardSharingOrder(sharing) : undefined,
      send,
    });
    void next.settled.then((result) => {
      if (result.status !== "unknown") retrying.current.delete(id);
      if (result.status === "succeeded") {
        owner.discard(id);
        router.refresh();
      }
    });
  }

  return (
    <div aria-live="polite" aria-relevant="additions text">
      {operations.length > 0 && (
        <aside dir={directionOf(locale)} aria-label={t("label")} className="fixed end-4 bottom-5 z-40 max-h-[50dvh] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-foreground/15 bg-surface p-3 text-sm shadow-lg">
          <details open>
            <summary className="cursor-pointer font-semibold">
              {t("label")} (<bdi>{operations.length}</bdi>) · {t(summary)}
            </summary>
            <ul className="mt-3 flex flex-col gap-3">
              {operations.map((operation) => (
                <li key={operation.id} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p dir="auto" className="break-words font-medium">{operation.label}</p>
                    <p>{t(operation.status)}</p>
                    {operation.status === "failed" && operation.error && <p className="break-words text-danger">{operation.error}</p>}
                    {operation.notice && <p className="break-words">{operation.notice}</p>}
                  </div>
                  {(operation.status === "failed" || operation.status === "succeeded") && (
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {operation.status === "failed" && (boardDraft(operation.snapshot) || newNoteDraft(operation.snapshot) || editNoteDraft(operation.snapshot) || boardInvitationDraft(operation.snapshot) || todoComposerDraft(operation.snapshot) || attachmentDraft(operation.snapshot) || commentEditDraft(operation.snapshot)) && (
                        <button type="button" aria-label={t("recoverFor", { label: operation.label })} className="underline" onClick={() => setRecovering(operation.id)}>
                          {t("recover")}
                        </button>
                      )}
                      {operation.status === "failed" && (boardSettingDraft(operation.snapshot) || boardSharingChoice(operation.snapshot)) && (
                        <button type="button" aria-label={t("retryChoiceFor", { label: operation.label })} className="underline" onClick={() => retry(operation.id)}>
                          {t("retryChoice")}
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={t(operation.status === "failed" && operation.snapshot ? "discardDraftFor" : "dismissFor", { label: operation.label })}
                        className="shrink-0 underline"
                        onClick={() => owner.discard(operation.id)}
                      >
                        {t(operation.status === "failed" && operation.snapshot ? "discardDraft" : "dismiss")}
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </details>
        </aside>
      )}
      {source && draft && <AddBoardDialog taken={[]} initial={draft} onClose={() => setRecovering(undefined)} onSaved={() => owner.discard(source.id)} />}
      {source && note && <NewTodoDialog board={note.board} shared={note.shared} color={note.color} initial={note} onClose={() => setRecovering(undefined)} onOperationSaved={() => owner.discard(source.id)} />}
      {source && editedNote && <EditNoteRecovery draft={editedNote} onClose={() => setRecovering(undefined)} onSaved={() => owner.discard(source.id)} />}
      {source && boardInvitation && <BoardInvitationRecovery draft={boardInvitation} onClose={() => setRecovering(undefined)} onSaved={() => owner.discard(source.id)} />}
      {source && composer && <TodoComposerRecovery draft={composer} onClose={() => setRecovering(undefined)} onSaved={() => owner.discard(source.id)} />}
      {source && attachment && <AttachmentRecovery draft={attachment} onClose={() => setRecovering(undefined)} onSaved={() => owner.discard(source.id)} />}
      {source && commentEdit && <CommentEditRecovery draft={commentEdit} onClose={() => setRecovering(undefined)} onSaved={() => owner.discard(source.id)} />}
    </div>
  );
}
