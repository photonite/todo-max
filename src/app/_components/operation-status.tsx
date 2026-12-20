"use client";

import { useTracked, useTrackedRouter } from "./fetch-activity";
import { useLocale, useTranslations } from "next-intl";

import { useEffect, useRef, useState } from "react";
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
  const { loading } = useTracked();
  const operations = useOperations();
  const router = useTrackedRouter();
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
  const pending = operations.filter((operation) => operation.status === "pending").length;
  const attention = operations.filter((operation) => operation.status === "failed" || operation.status === "unknown" || operation.notice).length;
  // The chip stays out of sight for quick saves: it arms only after a save has been pending for 400ms.
  const [armed, setArmed] = useState(false);
  const [open, setOpen] = useState(false);
  const [seenAttention, setSeenAttention] = useState(0);
  if (operations.length === 0 && armed) setArmed(false);
  if (attention !== seenAttention) {
    setSeenAttention(attention);
    if (attention > seenAttention) setOpen(true);
    if (attention === 0) setOpen(false);
  }
  useEffect(() => {
    if (pending === 0 || armed) return;
    const timer = setTimeout(() => setArmed(true), 400);
    return () => clearTimeout(timer);
  }, [pending, armed]);
  useEffect(() => {
    if (pending > 0) return;
    const finished = operations.filter((operation) => operation.status === "succeeded" && !operation.notice);
    if (finished.length === 0) return;
    // Show a brief tick after slow saves; drop quick ones at once.
    const timer = setTimeout(() => finished.forEach((operation) => owner.discard(operation.id)), armed && attention === 0 ? 900 : 0);
    return () => clearTimeout(timer);
  }, [operations, pending, attention, armed, owner]);
  // Saving state and a slow fetch are separate notes, so neither hides the other.
  const chip = attention > 0 ? "attention" : pending > 0 ? (armed ? "saving" : undefined) : armed && operations.length > 0 ? "saved" : undefined;
  const listed = operations.filter((operation) => operation.status !== "succeeded" || operation.notice);
  const chipLabel = chip === "attention" ? t("needsAttention", { count: attention }) : chip === "saving" ? t("savingCount", { count: pending }) : t("succeeded");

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
      {chip && (
        <button
          type="button"
          data-testid="save-chip"
          data-state={chip}
          aria-label={chipLabel}
          title={chipLabel}
          aria-expanded={chip === "attention" ? open : undefined}
          onClick={() => chip === "attention" && setOpen((value) => !value)}
          className="save-note fixed bottom-[4.5rem] left-4 z-40"
        >
          <span aria-hidden className="save-note-mark">{chip === "attention" ? "!" : chip === "saved" ? "✓" : <bdi>{pending}</bdi>}</span>
          {chip === "attention" && <bdi aria-hidden className="save-note-count">{attention}</bdi>}
        </button>
      )}
      {loading && (
        <div
          role="img"
          data-testid="load-chip"
          aria-label={t("loadingLabel")}
          title={t("loadingLabel")}
          className={`save-note load-note fixed bottom-[4.5rem] z-40 ${chip ? "left-[5.25rem]" : "left-4"}`}
        >
          <svg aria-hidden viewBox="0 0 24 24" className="load-glass" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h12M6 21h12M7.5 3c0 4.5 2.5 6.5 4.5 9-2 2.5-4.5 4.5-4.5 9M16.5 3c0 4.5-2.5 6.5-4.5 9 2 2.5 4.5 4.5 4.5 9" /><path className="load-sand" d="M9.8 19.5h4.4M10 7h4" fill="currentColor" /></svg>
        </div>
      )}
      <span className="sr-only">{[chip ? chipLabel : "", loading ? t("loadingLabel") : ""].filter(Boolean).join(". ")}</span>
      {chip === "attention" && open && listed.length > 0 && (
        <aside dir={directionOf(locale)} aria-label={t("label")} className="fixed bottom-[8rem] left-4 z-40 max-h-[50dvh] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-foreground/15 bg-surface p-3 text-sm shadow-lg">
          <div>
            <ul className="flex flex-col gap-3">
              {listed.map((operation) => (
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
          </div>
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
