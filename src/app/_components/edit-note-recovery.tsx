"use client";

import { useLayoutEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { updateTodo } from "../actions";
import type { EditNoteDraft } from "@/lib/form-operations/note-draft";
import { Sheet } from "./sheet";
import { TodoForm } from "./todo-form";

export function EditNoteRecovery({ draft, onClose, onSaved }: { draft: EditNoteDraft; onClose: () => void; onSaved: () => void }) {
  const t = useTranslations("todo");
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
  );
}
