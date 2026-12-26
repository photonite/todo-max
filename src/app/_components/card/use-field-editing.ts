"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { saveTodoEdit, type DescriptionConflict } from "../../../lib/form-operations/todo-edit-client";
import { validateTodo } from "../../../lib/todos/validation";
import type { Todo } from "../../../lib/todos/view";
import { useOperationOwner } from "@/app/_components/saving/operation-provider";
import type { usePendingNotes } from "./pending-notes";
import { useUnsaved } from "@/app/_components/saving/unsaved";
import type { useOptimisticCard } from "./use-optimistic-card";

/** Saving the open card's title, description and due date where they are edited, with the error or conflict of each. */
export function useFieldEditing({ todo, baseTodo, dirty, pendingNotes, card }: { todo: Todo; baseTodo: Todo; dirty: unknown; pendingNotes: ReturnType<typeof usePendingNotes>; card: ReturnType<typeof useOptimisticCard> }) {
  const t = useTranslations("todo");
  const formText = useTranslations("formOperations");
  const errorsText = useTranslations("errors");
  const locale = useLocale();
  const operationOwner = useOperationOwner();
  const { setEdited, nextAttempt } = card;
  type Field = "title" | "description" | "dueDate";
  const [fieldError, setFieldError] = useState<{ field: Field; message: string; typed: string; n: number; conflict?: DescriptionConflict } | null>(null);
  // A description is not editable again until its save has landed and the refresh has brought its new version.
  const [descriptionSaving, setDescriptionSaving] = useState(false);
  const [descriptionLanded, setDescriptionLanded] = useState(false);
  if (descriptionSaving && descriptionLanded && !dirty) {
    setDescriptionSaving(false);
    setDescriptionLanded(false);
  }
  // Should the refresh never bring the new version, the description does not stay shut for good.
  useEffect(() => {
    if (!descriptionLanded) return;
    const timer = setTimeout(() => { setDescriptionSaving(false); setDescriptionLanded(false); }, 8000);
    return () => clearTimeout(timer);
  }, [descriptionLanded]);
  // What the description was when its editing began, so a collaborator's newer one arriving meanwhile is a conflict, not overwritten.
  const descriptionBase = useRef<{ version: number; description: string } | null>(null);
  // The newest save of each field: an older one that fails afterwards must not reopen the field over it.
  const newestEdit = useRef<Partial<Record<Field, number>>>({});
  const typing = useRef(0);
  useUnsaved(() => typing.current > 0);
  const typingIn = useCallback((on: boolean) => { typing.current = Math.max(0, typing.current + (on ? 1 : -1)); }, []);
  // Each field saves where it is edited. The other two go along as they are shown, and the description only counts as changed when it is.
  function commitField(field: Field, next: string) {
    const values = { title: todo.title, description: todo.description ?? "", dueDate: todo.due_date ?? "", [field]: next };
    const conflict = fieldError?.conflict;
    const fail = (message: string, found?: DescriptionConflict) => setFieldError({ field, message, typed: next, n: nextAttempt(), conflict: found ?? conflict });
    if (!operationOwner.hasToken()) return fail(formText("authenticationError"));
    const check = validateTodo(values, errorsText);
    if (!check.ok) return fail(check.error);
    setFieldError(null);
    const base = conflict ?? (field === "description" ? descriptionBase.current : null) ?? { version: baseTodo.descriptionVersion, description: baseTodo.description ?? "" };
    if (field === "description") descriptionBase.current = null;
    const attempt = (newestEdit.current[field] = (newestEdit.current[field] ?? 0) + 1);
    const sent = { ...values, description: field === "description" ? values.description : base.description };
    const patch = { title: values.title.trim(), description: values.description, due_date: values.dueDate || null };
    if (field === "description") setDescriptionSaving(true);
    let found: DescriptionConflict | undefined;
    const operation = operationOwner.start({
      scope: `todo:${todo.id}`,
      order: `todo-edit:${todo.id}`,
      label: `${t("save")}: ${patch.title}`,
      // What Recover draft reopens if this save fails after the card is left.
      snapshot: { ...values, _recovery: "note-edit", id: todo.id, color: todo.color, paper: todo.paper, kind: todo.kind, baseVersion: String(base.version), baseDescription: base.description },
      authenticationError: formText("authenticationError"),
      send: (token) => saveTodoEdit(todo.id, { ...sent, baseVersion: base.version, baseDescription: base.description, only: field }, token, locale,
        { authentication: formText("authenticationError"), rejected: formText("saveError") }, (c) => { found = c; }),
    });
    setEdited(patch);
    pendingNotes.patch(todo.id, operation.id, patch);
    void operation.settled.then((result) => {
      if (result.status === "succeeded") {
        if (field === "description") setDescriptionLanded(true);
        pendingNotes.landDirty(operation.id);
        return;
      }
      if (field === "description") { setDescriptionSaving(false); setDescriptionLanded(false); }
      setEdited(null);
      pendingNotes.dropDirty(operation.id);
      if (result.status === "account-changed" || newestEdit.current[field] !== attempt) return;
      fail(result.status === "failed" ? result.error : formText("unknown"), found);
    });
  }
  // Editing the description starts from what it is now, so a collaborator's newer one arriving meanwhile is a conflict.
  const editingDescription = (on: boolean) => { if (on) descriptionBase.current = { version: baseTodo.descriptionVersion, description: baseTodo.description ?? "" }; typingIn(on); };
  return { fieldError, descriptionSaving, editingDescription, typingIn, commitField };
}
