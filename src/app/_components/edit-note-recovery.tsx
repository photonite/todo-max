"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { updateTodo } from "../actions";
import type { EditNoteDraft } from "@/lib/form-operations/note-draft";
import { primary, secondary } from "./buttons";
import { useOperationOwner } from "./operation-provider";
import { Sheet } from "./sheet";
import { TodoForm } from "./todo-form";

export function EditNoteRecovery({ draft, onClose, onSaved }: { draft: EditNoteDraft; onClose: () => void; onSaved: () => void }) {
  const t = useTranslations("todo");
  const operationsText = useTranslations("formOperations");
  const owner = useOperationOwner();
  const scope = `todo:${draft.id}`;
  const active = useRef(true);
  const [asking, setAsking] = useState(false);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  function close() {
    active.current = false;
    setAsking(false);
    onClose();
  }
  function requestClose() {
    if (owner.getSnapshot().some((operation) => operation.scope === scope && (operation.status === "pending" || operation.status === "unknown"))) setAsking(true);
    else close();
  }

  return (
    <>
      <Sheet title={t("edit")} onClose={requestClose}>
        <TodoForm
          action={updateTodo.bind(null, draft.id)}
          initial={draft}
          version={draft.baseVersion}
          kind={draft.kind}
          pickers={false}
          submitLabel={t("save")}
          tracked={{ type: "edit", id: draft.id, scope, active, onSubmitted: () => { onSaved(); close(); } }}
          onSaved={close}
          onCancel={close}
        />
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
