"use client";

import { quiet } from "./buttons";

import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { setStatus, undoComplete } from "../actions";
import { reopenTarget, type Todo } from "@/lib/todos/view";

type Toast = { kind: "undo"; id: string; title: string } | { kind: "message"; text: string };
type Completion = {
  /** Ids shown crossed out, on their way to Done. */
  crossing: ReadonlySet<string>;
  toggle: (todo: Todo, delay?: number) => void;
};

const Context = createContext<Completion>({ crossing: new Set(), toggle: () => {} });
export const useCompletion = () => useContext(Context);

const isRedirect = (e: unknown) => !!e && typeof e === "object" && "digest" in e && String(e.digest).startsWith("NEXT_REDIRECT");
const failure: Toast = { kind: "message", text: "Something went wrong. Please try again." };

/**
 * Completing lives above the board and the open note, because the note that was
 * ticked moves or unmounts while its animation and its Undo are still going.
 */
export function CompletionProvider({ children }: { children: React.ReactNode }) {
  const [crossing, setCrossing] = useState<ReadonlySet<string>>(new Set());
  const [toast, setToast] = useState<Toast | null>(null);
  const busy = useRef(new Set<string>());

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const call = useCallback((fn: () => Promise<void>, settled: () => void) => {
    startTransition(async () => {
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
      return setToast({ kind: "message", text: left === 1 ? "Finish its last subtask first." : `Finish its ${left} subtasks first.` });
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
      if (!(await undoComplete(id))) setToast({ kind: "message", text: "That can't be undone any more." });
    }, () => {});
  }

  const value = useMemo(() => ({ crossing, toggle }), [crossing, toggle]);
  return (
    <Context.Provider value={value}>
      {children}
      {toast && (
        <div role="status" data-testid="undo-toast" className="fixed bottom-5 left-4 z-40 flex min-h-12 max-w-[calc(100vw-6.5rem)] items-center gap-2 rounded-xl bg-foreground py-1 pr-1 pl-4 text-sm text-background shadow-lg">
          {toast.kind === "undo" ? (
            <>
              <span className="min-w-0 truncate">Finished “{toast.title}”</span>
              <button type="button" onClick={() => undo(toast.id)} className={`${quiet} !min-h-11 underline`}>Undo</button>
            </>
          ) : (
            <span className="py-2 pr-3">{toast.text}</span>
          )}
        </div>
      )}
    </Context.Provider>
  );
}
