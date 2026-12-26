"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useBackgroundSave } from "@/app/_components/saving/use-background-save";
import { useOperationOwner } from "@/app/_components/saving/operation-provider";
import { sendStatus, sendUndoComplete, statusScope } from "../../../lib/form-operations/todo-status-client";
import { quiet } from "@/app/_components/ui/buttons";
import { Rich } from "@/app/_components/ui/rich";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";
import { reopenTarget, type Status, type Todo } from "../../../lib/todos/view";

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
/** Short wait before sending a status toggle, so quick check/uncheck or uncheck/check sends nothing and adds no activity. */
const DEBOUNCE_MS = 400;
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
  const seq = useRef(new Map<string, number>());
  const latestDir = useRef(new Map<string, Direction>());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const inFlight = useRef(new Set<string>());
  // The last status the server acknowledged, which props still lack until the confirming refresh commits.
  const acked = useRef(new Map<string, Direction>());
  const inFlightDone = useRef(new Set<string>());
  const undone = useRef(new Set<string>());
  const locale = useLocale();
  const operationsText = useTranslations("formOperations");
  const owner = useOperationOwner();
  const save = useBackgroundSave();
  const accountRef = useRef(owner.getAccountId());

  useEffect(() => {
    const clearTimers = () => {
      for (const timer of timers.current.values()) clearTimeout(timer);
      timers.current.clear();
    };
    const unsubscribe = owner.subscribe(() => {
      if (owner.getAccountId() === accountRef.current) return;
      accountRef.current = owner.getAccountId();
      clearTimers();
      latestDir.current.clear();
      acked.current.clear();
      inFlight.current.clear();
      inFlightDone.current.clear();
      undone.current.clear();
      seq.current.clear();
      setSaving(new Map());
      setLanded(new Map());
      setToast(null);
    });
    return () => {
      unsubscribe();
      clearTimers();
    };
  }, [owner]);

  // Drop landed ids once the refresh carrying them has finished.
  if (!refreshing && landed.size > 0) setLanded(new Map());
  // Layout effects, so the next click already sees the cleared directions. The render above emptied `landed`, so the first reads what it held at the last commit; keep it declared before the second.
  const landedAtCommit = useRef<ReadonlyMap<string, Direction>>(landed);
  useLayoutEffect(() => {
    if (refreshing) return;
    for (const id of landedAtCommit.current.keys()) if (!saving.has(id)) latestDir.current.delete(id);
  }, [refreshing, saving]);
  useLayoutEffect(() => { landedAtCommit.current = landed; }, [landed]);

  // Once no save is waiting on a refresh, props carry the acknowledged statuses again.
  useEffect(() => {
    if (!refreshing && landed.size === 0) acked.current.clear();
  }, [refreshing, landed]);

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

  // Ticking, reopening and Undo go as tracked saves, ordered per todo so rapid clicks never block or race.
  const errors = useMemo(() => ({ authentication: operationsText("authenticationError"), rejected: operationsText("saveError") }), [operationsText]);

  const nextSeq = (id: string) => {
    const n = (seq.current.get(id) ?? 0) + 1;
    seq.current.set(id, n);
    return n;
  };

  const undoComplete = useCallback((id: string, title: string, mySeq: number) => {
    latestDir.current.set(id, "reopen");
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
        if (seq.current.get(id) !== mySeq) return;
        setSaving((current) => without(current, id));
        if (result.status === "succeeded" && result.value) {
          acked.current.set(id, "reopen");
          setLanded((current) => withEntry(current, id, "reopen"));
          startRefresh(() => router.refresh());
        } else {
          latestDir.current.delete(id);
          if (result.status === "succeeded") setToast({ kind: "message", key: "completion.cantUndo" });
          else if (result.status === "account-changed") setLanded((current) => without(current, id));
          else setToast(failure);
        }
      },
    });
  }, [save, errors, locale, router]);

  const toggle = useCallback((todo: Todo, delay = 0) => {
    const { id } = todo;
    const activeDir = latestDir.current.get(id);
    const currentlyDone = activeDir ? activeDir === "done" : todo.status === "done";
    const nextDir: Direction = currentlyDone ? "reopen" : "done";

    if (nextDir === "done") {
      const left = todo.subtasks.total - todo.subtasks.done;
      if (left > 0) return setToast({ kind: "message", key: "completion.finishLast", count: left });
    }

    const pendingTimer = timers.current.get(id);
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      timers.current.delete(id);
    }
    undone.current.delete(id);
    const mySeq = nextSeq(id);

    // Toggling back to the server's current state before the debounced save was sent needs no request or activity.
    const serverDone = acked.current.has(id) ? acked.current.get(id) === "done" : todo.status === "done";
    const matchesServer = (nextDir === "done") === serverDone;
    if (pendingTimer && matchesServer && !inFlight.current.has(id)) {
      latestDir.current.delete(id);
      setSaving((current) => without(current, id));
      setLanded((current) => without(current, id));
      setToast((current) => (current?.kind === "undo" && current.id === id ? null : current));
      return;
    }

    const send = (status: Status, dir: Direction) => {
      inFlight.current.add(id);
      if (dir === "done") inFlightDone.current.add(id);
      return save({
        scope: statusScope(id),
        label: todo.title,
        authenticationError: errors.authentication,
        order: statusScope(id),
        repeatable: true,
        refresh: false,
        send: (token) => sendStatus(id, status, token, locale, errors),
        after: (result) => {
          inFlight.current.delete(id);
          if (dir === "done") inFlightDone.current.delete(id);
          if (dir === "done" && undone.current.delete(id)) {
            if (result.status === "succeeded") undoComplete(id, todo.title, seq.current.get(id) ?? mySeq);
            return;
          }
          if (seq.current.get(id) !== mySeq) return;
          setSaving((current) => without(current, id));
          if (result.status === "succeeded") {
            acked.current.set(id, dir);
            setLanded((current) => withEntry(current, id, dir));
            startRefresh(() => router.refresh());
          } else {
            latestDir.current.delete(id);
            if (result.status === "account-changed") setLanded((current) => without(current, id));
            else setToast(failure);
          }
        },
      });
    };

    latestDir.current.set(id, nextDir);
    setSaving((current) => withEntry(current, id, nextDir));

    const account = owner.getAccountId();
    const wait = Math.max(delay, DEBOUNCE_MS);
    if (nextDir === "reopen") {
      setToast((current) => (current?.kind === "undo" && current.id === id ? null : current));
      timers.current.set(id, setTimeout(() => {
        timers.current.delete(id);
        if (owner.getAccountId() !== account) return;
        send(reopenTarget(todo), "reopen");
      }, wait));
      return;
    }

    setToast({ kind: "undo", id, title: todo.title });
    timers.current.set(id, setTimeout(() => {
      timers.current.delete(id);
      if (owner.getAccountId() !== account) return;
      send("done", "done");
    }, wait));
  }, [save, errors, locale, owner, router, undoComplete]);

  function undo(id: string, title: string) {
    setToast(null);
    const mySeq = nextSeq(id);
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
      // An earlier completion may still be in flight: it must be compensated once it lands.
      if (inFlightDone.current.has(id)) undone.current.add(id);
      latestDir.current.delete(id);
      setSaving((current) => without(current, id));
      setLanded((current) => without(current, id));
      return;
    }
    if (inFlightDone.current.has(id)) {
      undone.current.add(id);
      latestDir.current.delete(id);
      setSaving((current) => without(current, id));
      setLanded((current) => without(current, id));
      return;
    }
    setLanded((current) => without(current, id));
    undoComplete(id, title, mySeq);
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
