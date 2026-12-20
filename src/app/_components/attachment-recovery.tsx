"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { AttachmentDraft } from "@/lib/form-operations/attachment-client";
import { primary, secondary } from "./buttons";
import { Sheet } from "./sheet";
import { useAttachmentSave } from "./use-attachment-save";

export function AttachmentRecovery({ draft, onClose, onSaved }: {
  draft: AttachmentDraft; onClose: () => void; onSaved: () => void;
}) {
  const t = useTranslations("attach");
  const operationsText = useTranslations("formOperations");
  const [url, setUrl] = useState(draft.url);
  const [name, setName] = useState(draft.name);
  const [asking, setAsking] = useState(false);
  const active = useRef(true);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const attachment = useAttachmentSave({
    todoId: draft.todo, captureActive: () => () => active.current,
    onSaved: onClose, onOperationSaved: onSaved,
  });
  function close() {
    active.current = false;
    onClose();
  }
  function requestClose() {
    if (attachment.pending) setAsking(true);
    else close();
  }
  return (
    <>
      <Sheet title={t("attachLink")} onClose={requestClose}>
        <form className="flex flex-col gap-3" onSubmit={(event) => {
          event.preventDefault();
          if (url.trim()) attachment.save([{ name, url }]);
        }}>
          <label className="flex flex-col gap-1">{t("link")}
            <input autoFocus value={url} readOnly={attachment.pending} onChange={(event) => { setUrl(event.target.value); attachment.clearError(); }} className="rounded-md border border-current/30 bg-transparent px-2 py-1.5" />
          </label>
          <label className="flex flex-col gap-1">{t("name")}
            <input value={name} readOnly={attachment.pending} onChange={(event) => { setName(event.target.value); attachment.clearError(); }} maxLength={200} className="rounded-md border border-current/30 bg-transparent px-2 py-1.5" />
          </label>
          {attachment.pending && <p role="status">{operationsText(attachment.uncertain ? "unknown" : "pending")}</p>}
          {attachment.error && <p role="alert" className="text-danger">{attachment.error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className={secondary} onClick={requestClose}>{operationsText("dismiss")}</button>
            <button type="submit" className={primary} disabled={attachment.pending || !url.trim()}>{t("attachLink")}</button>
          </div>
        </form>
      </Sheet>
      {asking && (
        <Sheet title={operationsText("leaveTitle")} onClose={() => setAsking(false)}>
          <p className="mb-4 text-sm">{operationsText("leaveBody")}</p>
          <div className="flex justify-end gap-2">
            <button type="button" className={secondary} onClick={close}>{operationsText("leave")}</button>
            <button type="button" className={primary} data-autofocus onClick={() => setAsking(false)}>{operationsText("stay")}</button>
          </div>
        </Sheet>
      )}
    </>
  );
}
