"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { noteLookOrder, saveNoteLook, type NoteLookSetting } from "../../../lib/form-operations/note-look-client";
import type { Color, Frame, Paper, Size } from "../../../lib/todos/notes";
import type { Todo } from "../../../lib/todos/view";
import { useOperationOwner, useOperations } from "@/app/_components/saving/operation-provider";
import type { usePendingNotes } from "./pending-notes";

/** The open note's colour, paper, size and frame, shown as soon as they are chosen. */
export function useNoteLook({ todo, viewingBoard, pendingNotes, setError }: { todo: Todo; viewingBoard: string | null; pendingNotes: ReturnType<typeof usePendingNotes>; setError: (error: string | undefined) => void }) {
  const t = useTranslations("todo");
  const look = useTranslations("look");
  const formText = useTranslations("formOperations");
  const locale = useLocale();
  const operationOwner = useOperationOwner();
  const operations = useOperations();
  // A style choice shows at once and saves in the background; a key leaves the draft when the server shows it or its save fails.
  const [styled, setStyled] = useState<{ color?: Color; paper?: Paper; size?: Size | null; frame?: Frame | null }>({});
  const latest = useRef<Record<string, string | null>>({});
  const lookScope = `todo-look:${todo.id}`;
  const styleSaving = operations.some((operation) => operation.scope === lookScope && operation.status === "pending");
  const shown = {
    color: styled.color ?? todo.color,
    paper: styled.paper ?? todo.paper,
    size: "size" in styled ? styled.size! : todo.size,
    frame: "frame" in styled ? styled.frame! : todo.frame,
  };
  // When the server shows a choice, the draft for it is done.
  const [served, setServed] = useState({ color: todo.color, paper: todo.paper, size: todo.size, frame: todo.frame });
  if (served.color !== todo.color || served.paper !== todo.paper || served.size !== todo.size || served.frame !== todo.frame) {
    setServed({ color: todo.color, paper: todo.paper, size: todo.size, frame: todo.frame });
    const next = { ...styled };
    if (next.color === todo.color) delete next.color;
    if (next.paper === todo.paper) delete next.paper;
    if ("size" in next && next.size === todo.size) delete next.size;
    if ("frame" in next && next.frame === todo.frame) delete next.frame;
    setStyled(next);
  }
  function chooseLook(setting: NoteLookSetting, value: string | null) {
    if (!operationOwner.getAccountId()) {
      setError(formText("authenticationError"));
      return;
    }
    setError(undefined);
    latest.current[setting] = value;
    setStyled((draft) => ({ ...draft, [setting]: value }));
    const draft = { todo: todo.id, setting, value: value ?? "", board: viewingBoard ?? "" };
    const operation = operationOwner.start({
      scope: lookScope,
      label: `${todo.title} · ${look("style")}`,
      authenticationError: formText("authenticationError"),
      order: noteLookOrder(draft),
      send: (token) => saveNoteLook(draft, token, locale, { authentication: formText("authenticationError"), rejected: t("error") }),
    });
    pendingNotes.patch(todo.id, operation.id, { [setting]: value }, setting === "frame" || setting === "size" ? viewingBoard : undefined);
    void operation.settled.then((result) => {
      if (result.status === "succeeded") {
        // One refresh once the last style save of this note is done, not one per click.
        const last = !operationOwner.getSnapshot().some((o) => o.scope === lookScope && o.status === "pending");
        pendingNotes.landDirty(operation.id, last);
        return;
      }
      pendingNotes.dropDirty(operation.id);
      if (result.status === "account-changed") return;
      // Only the newest choice of a setting goes back; an older failure leaves the newer one showing.
      if (latest.current[setting] === value) setStyled((d) => { const next = { ...d }; delete next[setting]; return next; });
      setError(result.status === "failed" ? result.error : formText("unknown"));
    });
  }
  return { shown, styleSaving, chooseLook };
}
