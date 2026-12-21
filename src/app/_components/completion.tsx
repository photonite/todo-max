"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useBackgroundSave } from "./use-background-save";
import { sendStatus, sendUndoComplete, statusScope } from "@/lib/form-operations/todo-status-client";
import { quiet } from "./buttons";
import { Rich } from "./rich";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { reopenTarget, type Status, type Todo } from "@/lib/todos/view";

type Toast = { kind: "undo"; id: string; title: string } | { kind: "message"; key: string; count?: number };
type Completion = {
  /** Ids shown crossed out, on their way to Done. */
  crossing: ReadonlySet<string>;
  toggle: (todo: Todo, delay?: number) => void;
};

const Context = createContext<Completion>({ crossing: new Set(), toggle: () => {} });
export const useCompletion = () => useContext(Context);

const failure: Toast = { kind: "message", key: "common.tryAgain" };
const without = (set: ReadonlySet<string>, id: string) => {
  if (!set.has(id)) return set;
  const next = new Set(set);
  next.delete(id);
  return next;
};

/**
 * Completing lives above the board and the open note, because the note that was
 * ticked moves or unmounts while its animation and its Undo are still going.
 */
export function CompletionProvider({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const router = useRouter();
  const [savingIds, setSavingIds] = useState<ReadonlySet<string>>(new Set());
  // Ids whose "done" save already succeeded: kept crossed out until the quiet refresh commits the new board.
  const [landedIds, setLandedIds] = useState<ReadonlySet<string>>(new Set());
  const [refreshing, startRefresh] = useTransition();
  const [toast, setToast] = useState<Toast | null>(null);
  const busy = useRef(new Set<string>());
  const locale = useLocale();
  const operationsText = useTranslations("formOperations");
  const save = useBackgroundSave();

  // Drop landed ids once the refresh carrying them has finished.
  if (!refreshing && landedIds.size > 0) setLandedIds(new Set());

  const crossing = useMemo(() => {
    if (landedIds.size === 0) return savingIds;
    if (savingIds.size === 0) return landedIds;
    return new Set([...savingIds, ...landedIds]);
  }, [savingIds, landedIds]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Ticking, reopening and Undo go as tracked saves, so the board and the open note stay usable while they save.
  const errors = useMemo(() => ({ authentication: operationsText("authenticationError"), rejected: operationsText("saveError") }), [operationsText]);

  const toggle = useCallback((todo: Todo, delay = 0) => {
    const { id } = todo;
    if (busy.current.has(id)) return;
    busy.current.add(id);
    const send = (status: Status, after: (ok: boolean) => void) => save({
      scope: statusScope(id),
      label: todo.title,
      authenticationError: errors.authentication,
      order: statusScope(id),
      repeatable: true,
      refresh: status !== "done",
      send: (token) => sendStatus(id, status, token, locale, errors),
      after: (result) => {
        busy.current.delete(id);
        if (result.status === "succeeded" && status === "done") {
          setSavingIds((current) => without(current, id));
          setLandedIds((current) => new Set(current).add(id));
          startRefresh(() => router.refresh());
          after(true);
        } else {
          setSavingIds((current) => without(current, id));
          if (result.status === "account-changed") setLandedIds((current) => without(current, id));
          else after(result.status === "succeeded");
        }
      },
    });
    if (todo.status === "done") return void send(reopenTarget(todo), (ok) => { if (!ok) setToast(failure); });

    const left = todo.subtasks.total - todo.subtasks.done;
    if (left > 0) {
      busy.current.delete(id);
      return setToast({ kind: "message", key: "completion.finishLast", count: left });
    }

    setSavingIds((current) => new Set(current).add(id));
    setTimeout(() => {
      send("done", (ok) => setToast(ok ? { kind: "undo", id, title: todo.title } : failure));
    }, delay);
  }, [save, errors, locale, router]);

  function undo(id: string, title: string) {
    setToast(null);
    setSavingIds((current) => without(current, id));
    setLandedIds((current) => without(current, id));
    save({
      scope: statusScope(id),
      label: title,
      authenticationError: errors.authentication,
      order: statusScope(id),
      repeatable: true,
      send: (token) => sendUndoComplete(id, token, locale, errors),
      after: (result) => {
        if (result.status === "succeeded" && !result.value) setToast({ kind: "message", key: "completion.cantUndo" });
        else if (result.status !== "succeeded" && result.status !== "account-changed") setToast(failure);
      },
    });
  }

  const value = useMemo(() => ({ crossing, toggle }), [crossing, toggle]);
  return (
    <Context.Provider value={value}>
      {children}
      {toast && (
        <div role="status" data-testid="undo-toast" className="fixed bottom-5 start-4 z-40 flex min-h-12 max-w-[calc(100vw-6.5rem)] items-center gap-2 rounded-xl bg-foreground py-1 pe-1 ps-4 text-sm text-background shadow-lg">
          {toast.kind === "undo" ? (
            <>
              <span className="min-w-0 truncate"><Rich text={t("completion.finished", { title: toast.title })} /></span>
              <button type="button" onClick={() => undo(toast.id, toast.title)} className={`${quiet} !min-h-11 underline`}>{t("common.undo")}</button>
            </>
          ) : (
            <span className="py-2 pe-3">{t(toast.key, { count: toast.count ?? 0 })}</span>
          )}
        </div>
      )}
    </Context.Provider>
  );
}
