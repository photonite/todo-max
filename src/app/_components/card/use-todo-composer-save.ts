"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { saveTodoComposer, type TodoComposerDraft } from "../../../lib/form-operations/todo-composer-client";
import { useOperationOwner, useOperations } from "@/app/_components/saving/operation-provider";

export function useTodoComposerSave({ todoId, captureActive, onSaved, onOperationSaved }: {
  todoId: string; captureActive: () => () => boolean;
  onSaved: (mode: TodoComposerDraft["mode"]) => void; onOperationSaved?: () => void;
}) {
  const t = useTranslations("timeline");
  const operationsText = useTranslations("formOperations");
  const locale = useLocale();
  const owner = useOperationOwner();
  const operations = useOperations();
  const router = useRouter();
  const busy = useRef(false);
  const previousFailure = useRef<number | null>(null);
  const [error, setError] = useState<string>();
  const scope = `todo:${todoId}:composer`;
  const pending = operations.some((operation) => operation.scope === scope
    && (operation.status === "pending" || operation.status === "unknown"));
  const uncertain = operations.some((operation) => operation.scope === scope && operation.status === "unknown");

  function send(text: string, mode: TodoComposerDraft["mode"]) {
    if (busy.current || owner.getSnapshot().some((operation) => operation.scope === scope
      && (operation.status === "pending" || operation.status === "unknown"))) return;
    busy.current = true;
    setError(undefined);
    const active = captureActive();
    const snapshot: TodoComposerDraft = { kind: "todo-composer", todo: todoId, mode, text };
    const label = t(mode === "comment" ? "send" : mode === "note" ? "addSubnote" : "addSubtask");
    const operation = owner.start({
      scope,
      label: `${label}: ${text.trim().slice(0, 60)}`,
      snapshot,
      authenticationError: operationsText("authenticationError"),
      send: (token) => saveTodoComposer(snapshot, token, locale, {
        authentication: operationsText("authenticationError"),
        rejected: t(mode === "comment" ? "commentFail" : mode === "note" ? "subnoteFail" : "subtaskFail"),
      }),
    });
    void operation.settled.then((result) => {
      if (result.status === "account-changed") return;
      if (result.status === "succeeded") {
        if (previousFailure.current !== null) owner.discard(previousFailure.current);
        onOperationSaved?.();
        if (active()) onSaved(mode);
        router.refresh();
      } else if (active()) {
        setError(result.status === "failed" ? result.error : operationsText("unknown"));
        if (result.status === "failed") previousFailure.current = operation.id;
      }
      if (result.status !== "unknown") busy.current = false;
    });
  }
  return { send, pending, uncertain, error, clearError: () => setError(undefined) };
}
