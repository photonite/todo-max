"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { primary, secondary } from "@/app/_components/ui/buttons";
import { Sheet } from "@/app/_components/ui/sheet";
import { useTrackedAction } from "@/app/_components/saving/use-tracked-action";

export type CommentEditDraft = { kind: "comment-edit"; comment: string; body: string };

export function commentEditDraft(snapshot: Readonly<Record<string, string | readonly string[]>> | undefined): CommentEditDraft | null {
  if (!snapshot || snapshot.kind !== "comment-edit" || typeof snapshot.comment !== "string" || typeof snapshot.body !== "string") return null;
  if (!/^[1-9]\d*$/.test(snapshot.comment) || !snapshot.body.trim()) return null;
  return { kind: "comment-edit", comment: snapshot.comment, body: snapshot.body };
}

export function CommentEditRecovery({ draft, onClose, onSaved }: {
  draft: CommentEditDraft;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("timeline");
  const c = useTranslations("common");
  const operationsText = useTranslations("formOperations");
  const [body, setBody] = useState(draft.body);
  const action = useTrackedAction("comment");
  const pending = action.pending(`edit:${draft.comment}`);
  return (
    <Sheet title={t("editYours")} onClose={onClose}>
      <form className="flex flex-col gap-3" onSubmit={(event) => {
        event.preventDefault();
        if (pending || !body.trim()) return;
        action.run({
          key: `edit:${draft.comment}`,
          label: t("editComment"),
          path: `/api/form-saves/comments/${draft.comment}/edit`,
          fields: { body },
          snapshot: { kind: "comment-edit", comment: draft.comment, body },
          rejected: c("tryAgain"),
          onSuccess: onSaved,
        });
      }}>
        <textarea autoFocus dir="auto" aria-label={t("editYours")} value={body} readOnly={pending} onChange={(event) => setBody(event.target.value)} className="min-h-24 w-full rounded-xl border border-current/30 bg-transparent p-3" />
        {pending && <p role="status">{operationsText("pending")}</p>}
        {action.error && <p role="alert" className="text-danger">{action.error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className={secondary} disabled={pending} onClick={onClose}>{c("cancel")}</button>
          <button type="submit" className={primary} disabled={pending || !body.trim()}>{t("save")}</button>
        </div>
      </form>
    </Sheet>
  );
}
