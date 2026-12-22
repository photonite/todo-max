"use client";

import { useLayoutEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import type { EditNoteDraft } from "@/lib/form-operations/note-draft";
import { Sheet } from "./sheet";
import { TodoForm } from "./todo-form";
import { usePendingNotes } from "./pending-notes";

export function EditNoteRecovery({ draft, onClose, onSaved }: { draft: EditNoteDraft; onClose: () => void; onSaved: () => void }) {
  const t = useTranslations("todo");
  const pendingNotes = usePendingNotes();
  const scope = `todo:${draft.id}`;
  const active = useRef(true);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  function close() {
    active.current = false;
    onClose();
  }

  return (
    <Sheet title={t("edit")} onClose={close}>
      <TodoForm
        initial={draft}
        version={draft.baseVersion}
        kind={draft.kind}
        pickers={false}
        submitLabel={t("save")}
        tracked={{
          type: "edit", id: draft.id, scope, active,
          onSubmitted: ({ operation, values }) => {
            pendingNotes.patch(draft.id, operation, { title: values.title.trim(), description: values.description, due_date: values.dueDate || null });
            onSaved();
            close();
          },
          onSucceeded: (operation) => pendingNotes.landDirty(operation),
          onFailed: (operation) => pendingNotes.dropDirty(operation),
        }}
        onCancel={close}
      />
    </Sheet>
  );
}
