"use client";

import { useTrackedTransition } from "./fetch-activity";
import { useTranslations } from "next-intl";
import { quiet } from "./buttons";
import { Rich } from "./rich";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { setStatus, undoComplete } from "../actions";
import { reopenTarget, type Todo } from "@/lib/todos/view";

type Toast = { kind: "undo"; id: string; title: string } | { kind: "message"; key: string; count?: number };
type Completion = {
  /** Ids shown crossed out, on their way to Done. */
  crossing: ReadonlySet<string>;
  toggle: (todo: Todo, delay?: number) => void;
};

const Context = createContext<Completion>({ crossing: new Set(), toggle: () => {} });
export const useCompletion = () => useContext(Context);

const isRedirect = (e: unknown) => !!e && typeof e === "object" && "digest" in e && String(e.digest).startsWith("NEXT_REDIRECT");
const failure: Toast = { kind: "message", key: "common.tryAgain" };

/**
 * Completing lives above the board and the open note, because the note that was
 * ticked moves or unmounts while its animation and its Undo are still going.
 */
export function CompletionProvider({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const [crossing, setCrossing] = useState<ReadonlySet<string>>(new Set());
  const [toast, setToast] = useState<Toast | null>(null);
  const busy = useRef(new Set<string>());
  const [, startTracked] = useTrackedTransition();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const call = useCallback((fn: () => Promise<void>, settled: () => void) => {
    startTracked(async () => {
      try {
        await fn();
      } catch (e) {
        if (isRedirect(e)) throw e;
        setToast(failure);
      } finally {
        settled();
      }
    });
  }, []);

  const toggle = useCallback((todo: Todo, delay = 0) => {
    const { id } = todo;
    if (busy.current.has(id)) return;
    busy.current.add(id);
    const settled = () => {
      busy.current.delete(id);
      setCrossing((current) => new Set([...current].filter((x) => x !== id)));
    };
    if (todo.status === "done") return call(() => setStatus(id, reopenTarget(todo)), settled);

    const left = todo.subtasks.total - todo.subtasks.done;
    if (left > 0) {
      busy.current.delete(id);
      return setToast({ kind: "message", key: "completion.finishLast", count: left });
    }

    setCrossing((current) => new Set(current).add(id));
    setTimeout(() => {
      call(async () => {
        await setStatus(id, "done");
        setToast({ kind: "undo", id, title: todo.title });
      }, settled);
    }, delay);
  }, [call]);

  function undo(id: string) {
    setToast(null);
    call(async () => {
      if (!(await undoComplete(id))) setToast({ kind: "message", key: "completion.cantUndo" });
    }, () => {});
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
              <button type="button" onClick={() => undo(toast.id)} className={`${quiet} !min-h-11 underline`}>{t("common.undo")}</button>
            </>
          ) : (
            <span className="py-2 pe-3">{t(toast.key, { count: toast.count ?? 0 })}</span>
          )}
        </div>
      )}
    </Context.Provider>
  );
}
