"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { EditNoteDraft } from "../../../lib/form-operations/note-draft";
import { Sheet } from "@/app/_components/ui/sheet";
import { TodoForm, type EditConflict } from "./todo-form";
import { useOperationOwner } from "@/app/_components/saving/operation-provider";
import { usePendingNotes } from "./pending-notes";

export function EditNoteRecovery({ draft, onClose, onSaved }: { draft: EditNoteDraft; onClose: () => void; onSaved: () => void }) {
  const t = useTranslations("todo");
  const owner = useOperationOwner();
  const pendingNotes = usePendingNotes();
  const [editConflict, setEditConflict] = useState<EditConflict | null>(null);
  const scope = `todo:${draft.id}`;
  const active = useRef(true);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  // Discarding the failed operation makes the old form ask to close; that must not close the sheet while the conflict form replaces it.
  const converting = useRef(false);
  useLayoutEffect(() => { converting.current = false; }, [editConflict]);

  function close() {
    active.current = false;
    onClose();
  }

  return (
    <Sheet title={t("edit")} onClose={close}>
      <TodoForm
        key={editConflict ? `conflict-${editConflict.version}` : "recover"}
        initial={editConflict ? editConflict.values : draft}
        version={editConflict ? editConflict.version : draft.baseVersion}
        conflict={editConflict ?? undefined}
        kind={draft.kind}
        pickers={false}
        submitLabel={t("save")}
        tracked={{
          type: "edit", id: draft.id, scope, active,
          onSubmitted: ({ operation, values }) => {
            pendingNotes.patch(draft.id, operation, { title: values.title.trim(), description: values.description, due_date: values.dueDate || null });
          },
          onSucceeded: (operation) => {
            pendingNotes.landDirty(operation);
            onSaved();
            close();
          },
          onFailed: (operationId, conflict) => {
            pendingNotes.dropDirty(operationId);
            if (conflict && active.current) {
              converting.current = true;
              setEditConflict(conflict);
              owner.discard(operationId);
            } else {
              onSaved();
              close();
            }
          },
        }}
        onCancel={() => { if (!converting.current) close(); }}
      />
    </Sheet>
  );
}
