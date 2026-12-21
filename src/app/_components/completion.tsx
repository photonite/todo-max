"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useBackgroundSave } from "./use-background-save";
import { sendStatus, sendUndoComplete, statusScope } from "@/lib/form-operations/todo-status-client";
import { quiet } from "./buttons";
import { Rich } from "./rich";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { reopenTarget, type Status, type Todo } from "@/lib/todos/view";

type Direction = "done" | "reopen";
type Toast = { kind: "undo"; id: string; title: string } | { kind: "message"; key: string; count?: number };
type Completion = {
  /** Ids shown crossed out, on their way to Done. */
  crossing: ReadonlySet<string>;
  /** Ids shown unchecked, on their way back from Done. */
  reopening: ReadonlySet<string>;
  toggle: (todo: Todo, delay?: number) => void;
};

const empty = new Set<string>();
const Context = createContext<Completion>({ crossing: empty, reopening: empty, toggle: () => {} });
export const useCompletion = () => useContext(Context);

const failure: Toast = { kind: "message", key: "common.tryAgain" };
const withEntry = (map: ReadonlyMap<string, Direction>, id: string, dir: Direction) => new Map(map).set(id, dir);
const without = (map: ReadonlyMap<string, Direction>, id: string) => {
  if (!map.has(id)) return map;
  const next = new Map(map);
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
  const [saving, setSaving] = useState<ReadonlyMap<string, Direction>>(new Map());
  // Ids whose status save succeeded: held in their optimistic state until the quiet refresh commits the new board.
  const [landed, setLanded] = useState<ReadonlyMap<string, Direction>>(new Map());
  const [refreshing, startRefresh] = useTransition();
  const [toast, setToast] = useState<Toast | null>(null);
  const busy = useRef(new Set<string>());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const inFlight = useRef(new Set<string>());
  const undone = useRef(new Set<string>());
  const locale = useLocale();
  const operationsText = useTranslations("formOperations");
  const save = useBackgroundSave();

  // Drop landed ids once the refresh carrying them has finished.
  if (!refreshing && landed.size > 0) setLanded(new Map());

  const { crossing, reopening } = useMemo(() => {
    const cross = new Set<string>();
    const reopen = new Set<string>();
    for (const [id, dir] of landed) (dir === "done" ? cross : reopen).add(id);
    for (const [id, dir] of saving) {
      (dir === "done" ? reopen : cross).delete(id);
      (dir === "done" ? cross : reopen).add(id);
    }
    return { crossing: cross, reopening: reopen };
  }, [saving, landed]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Ticking, reopening and Undo go as tracked saves, so the board and the open note stay usable while they save.
  const errors = useMemo(() => ({ authentication: operationsText("authenticationError"), rejected: operationsText("saveError") }), [operationsText]);

  const undoComplete = useCallback((id: string, title: string) => {
    setSaving((current) => withEntry(current, id, "reopen"));
    save({
      scope: statusScope(id),
      label: title,
      authenticationError: errors.authentication,
      order: statusScope(id),
      repeatable: true,
      refresh: false,
      send: (token) => sendUndoComplete(id, token, locale, errors),
      after: (result) => {
        setSaving((current) => without(current, id));
        if (result.status === "succeeded" && result.value) {
          setLanded((current) => withEntry(current, id, "reopen"));
          startRefresh(() => router.refresh());
        } else if (result.status === "succeeded") {
          setToast({ kind: "message", key: "completion.cantUndo" });
        } else if (result.status === "account-changed") {
          setLanded((current) => without(current, id));
        } else {
          setToast(failure);
        }
      },
    });
  }, [save, errors, locale, router]);

  const toggle = useCallback((todo: Todo, delay = 0) => {
    const { id } = todo;
    if (busy.current.has(id)) return;
    busy.current.add(id);
    undone.current.delete(id);
    const send = (status: Status, after: (ok: boolean) => void) => {
      const dir: Direction = status === "done" ? "done" : "reopen";
      if (dir === "done") inFlight.current.add(id);
      return save({
        scope: statusScope(id),
        label: todo.title,
        authenticationError: errors.authentication,
        order: statusScope(id),
        repeatable: true,
        refresh: false,
        send: (token) => sendStatus(id, status, token, locale, errors),
        after: (result) => {
          busy.current.delete(id);
          if (dir === "done") inFlight.current.delete(id);
          if (dir === "done" && undone.current.delete(id)) {
            if (result.status === "succeeded") undoComplete(id, todo.title);
            return;
          }
          setSaving((current) => without(current, id));
          if (result.status === "succeeded") {
            setLanded((current) => withEntry(current, id, dir));
            startRefresh(() => router.refresh());
            after(true);
          } else if (result.status === "account-changed") {
            setLanded((current) => without(current, id));
          } else {
            after(false);
          }
        },
      });
    };
    if (todo.status === "done") {
      setSaving((current) => withEntry(current, id, "reopen"));
      return void send(reopenTarget(todo), (ok) => { if (!ok) setToast(failure); });
    }

    const left = todo.subtasks.total - todo.subtasks.done;
    if (left > 0) {
      busy.current.delete(id);
      return setToast({ kind: "message", key: "completion.finishLast", count: left });
    }

    setSaving((current) => withEntry(current, id, "done"));
    setToast({ kind: "undo", id, title: todo.title });
    timers.current.set(id, setTimeout(() => {
      timers.current.delete(id);
      send("done", (ok) => { if (!ok) setToast(failure); });
    }, delay));
  }, [save, errors, locale, router, undoComplete]);

  function undo(id: string, title: string) {
    setToast(null);
    setSaving((current) => without(current, id));
    setLanded((current) => without(current, id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
      busy.current.delete(id);
      return;
    }
    if (inFlight.current.has(id)) {
      undone.current.add(id);
      busy.current.delete(id);
      return;
    }
    undoComplete(id, title);
  }

  const value = useMemo(() => ({ crossing, reopening, toggle }), [crossing, reopening, toggle]);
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
