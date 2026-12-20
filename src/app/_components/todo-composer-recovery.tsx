"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { TodoComposerDraft } from "@/lib/form-operations/todo-composer-client";
import { isBlank } from "@/lib/todos/timeline";
import { primary, secondary } from "./buttons";
import { Sheet } from "./sheet";
import { useTodoComposerSave } from "./use-todo-composer-save";

export function TodoComposerRecovery({ draft, onClose, onSaved }: {
  draft: TodoComposerDraft; onClose: () => void; onSaved: () => void;
}) {
  const t = useTranslations("timeline");
  const operationsText = useTranslations("formOperations");
  const [text, setText] = useState(draft.text);
  const [asking, setAsking] = useState(false);
  const active = useRef(true);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const composer = useTodoComposerSave({
    todoId: draft.todo,
    captureActive: () => () => active.current,
    onSaved: onClose,
    onOperationSaved: onSaved,
  });
  const title = t(draft.mode === "comment" ? "writeComment" : draft.mode === "note" ? "newSubnote" : "newSubtask");
  const submit = t(draft.mode === "comment" ? "send" : draft.mode === "note" ? "addSubnote" : "addSubtask");
  function close() {
    active.current = false;
    onClose();
  }
  function requestClose() {
    if (composer.pending) setAsking(true);
    else close();
  }
  return (
    <>
      <Sheet title={title} onClose={requestClose}>
        <form className="flex flex-col gap-3" onSubmit={(event) => {
          event.preventDefault();
          if (!isBlank(text)) composer.send(text, draft.mode);
        }}>
          <label className="flex flex-col gap-1">
            {title}
            <textarea autoFocus value={text} readOnly={composer.pending} onChange={(event) => { setText(event.target.value); composer.clearError(); }} className="min-h-24 rounded-md border border-current/30 bg-transparent px-2 py-1.5" />
          </label>
          {composer.pending && <p role="status">{operationsText(composer.uncertain ? "unknown" : "pending")}</p>}
          {composer.error && <p role="alert" className="text-danger">{composer.error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className={secondary} onClick={requestClose}>{operationsText("dismiss")}</button>
            <button type="submit" className={primary} disabled={composer.pending || isBlank(text)}>{submit}</button>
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
