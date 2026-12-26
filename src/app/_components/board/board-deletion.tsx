"use client";

import { useLocale, useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { departureScope, sendDeparture, type Departure } from "../../../lib/form-operations/todo-departure-client";
import { quiet } from "@/app/_components/ui/buttons";
import { useTrackedRouter } from "@/app/_components/saving/fetch-activity";
import { useOperationOwner } from "@/app/_components/saving/operation-provider";
import { Rich } from "@/app/_components/ui/rich";

/** How long a deleted note can still be taken back. */
export const UNDO_MS = 6000;

/** `batch` ties together the notes deleted in one go from the selection bar, so they share one toast and one Undo. */
type Item = { id: string; title: string; batch?: string };
type Deletion = {
  /** Notes taken off the board, whether still to be deleted or already on their way. */
  hidden: ReadonlySet<string>;
  /** A delete waits for the undo window; leaving a note that is someone else's has nothing to undo and goes at once. */
  remove: (todo: Item, kind: Departure) => void;
  /** Deletes or leaves many notes at once, with one toast and one Undo for the deletes. */
  removeMany: (todos: (Item & { kind: Departure })[]) => void;
};

const Context = createContext<Deletion>({ hidden: new Set(), remove: () => {}, removeMany: () => {} });
export const useBoardDeletion = () => useContext(Context);

/**
 * Deleting from the board lives above it, because the note is gone from the board while its Undo is still on offer.
 * The server only hears about it when the window ends, or when the page is put away, so Undo needs nothing from it.
 */
export function BoardDeletionProvider({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const locale = useLocale();
  const owner = useOperationOwner();
  const router = useTrackedRouter();
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [waiting, setWaiting] = useState<Item[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const items = useRef(new Map<string, Item>());

  const show = useCallback((id: string) => setHidden((current) => new Set([...current].filter((x) => x !== id))), []);

  const send = useCallback((item: Item, kind: Departure, keepalive = false) => {
    const errors = { authentication: t("formOperations.authenticationError"), rejected: t("note.deleteFailed") };
    const operation = owner.start({
      scope: departureScope(kind, item.id),
      label: t(kind === "delete" ? "note.deleting" : "note.leaving", { title: item.title }),
      authenticationError: errors.authentication,
      repeatable: kind === "delete",
      send: (token) => sendDeparture(kind, item.id, token, locale, errors, keepalive),
    });
    void operation.settled.then((result) => {
      if (result.status === "succeeded") router.refresh();
      // A note that could not be deleted comes back onto the board.
      else if (result.status !== "unknown") show(item.id);
    });
  }, [owner, locale, router, show, t]);

  const commit = useCallback((id: string, keepalive = false) => {
    const item = items.current.get(id);
    if (!item) return;
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    items.current.delete(id);
    setWaiting((current) => current.filter((entry) => entry.id !== id));
    send(item, "delete", keepalive);
  }, [send]);

  const remove = useCallback((todo: Item, kind: Departure) => {
    setHidden((current) => new Set(current).add(todo.id));
    if (kind === "leave") return send(todo, "leave");
    items.current.set(todo.id, todo);
    setWaiting((current) => [...current.filter((entry) => entry.id !== todo.id), todo]);
    timers.current.set(todo.id, setTimeout(() => commit(todo.id), UNDO_MS));
  }, [commit, send]);

  const removeMany = useCallback((todos: (Item & { kind: Departure })[]) => {
    const batch = crypto.randomUUID();
    for (const { kind, ...todo } of todos) remove({ ...todo, batch }, kind);
  }, [remove]);

  function undo(ids: string[]) {
    for (const id of ids) {
      clearTimeout(timers.current.get(id));
      timers.current.delete(id);
      items.current.delete(id);
      show(id);
    }
    setWaiting((current) => current.filter((entry) => !ids.includes(entry.id)));
  }

  // A page that is closing or put away finishes what was deleted, so a note does not come back.
  useEffect(() => {
    const flush = () => [...items.current.keys()].forEach((id) => commit(id, true));
    const onVisibility = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => { window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", onVisibility); };
  }, [commit]);

  const value = useMemo(() => ({ hidden, remove, removeMany }), [hidden, remove, removeMany]);
  const last = waiting[waiting.length - 1];
  const together = last?.batch ? waiting.filter((entry) => entry.batch === last.batch) : last ? [last] : [];
  return (
    <Context.Provider value={value}>
      {children}
      {last && (
        <div role="status" data-testid="delete-toast" className="fixed bottom-5 start-4 z-40 flex min-h-12 max-w-[calc(100vw-6.5rem)] items-center gap-2 rounded-xl bg-foreground py-1 pe-1 ps-4 text-sm text-background shadow-lg">
          <span className="min-w-0 truncate"><Rich text={together.length > 1 ? t("selection.deleted", { count: together.length }) : t("note.deleted", { title: last.title })} /></span>
          <button type="button" data-testid="delete-undo" onClick={() => undo(together.map((entry) => entry.id))} className={`${quiet} !min-h-11 underline`}>{t("common.undo")}</button>
        </div>
      )}
    </Context.Provider>
  );
}
