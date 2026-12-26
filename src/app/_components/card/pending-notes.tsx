"use client";

import * as PaperArt from "@/app/_components/art/paper";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Kind } from "../../../lib/todos/kinds";
import type { Color, Frame, Paper, Size } from "../../../lib/todos/notes";
import { useTrackedTransition } from "@/app/_components/saving/fetch-activity";
import { useOperationOwner, useOperations } from "@/app/_components/saving/operation-provider";
import { FrameMark } from "./frame";
import { Rich } from "@/app/_components/ui/rich";

export type PendingNote = {
  /** The id of the save that will make it. */
  id: number;
  board: string | null;
  title: string;
  color: Color;
  paper: Paper;
  frame: Frame | null;
  size: Size | null;
  kind: Kind;
  /** Saved: it stays until the board has been refreshed, so it is replaced without a flash. */
  landed: boolean;
};

export type DirtyPatch = Partial<{
  title: string;
  description: string | null;
  due_date: string | null;
  color: Color;
  paper: Paper;
  frame: Frame | null;
  size: Size | null;
  kind: Kind;
  pinned: boolean;
}>;

type DirtyEntry = {
  opId: number;
  todoId: string;
  fields: DirtyPatch;
  /** Defined when board-specific presentation fields (pin, frame, size) belong to a specific board context (null = personal). */
  board?: string | null;
  landed: boolean;
  /** True when a succeeded save deferred its refresh until a newer save in the same scope finishes. */
  deferred: boolean;
};

type Pending = {
  notes: readonly PendingNote[];
  dirty: ReadonlyMap<string, DirtyPatch>;
  /** Returns merged dirty fields for a card in the given board context (global fields + matching board fields). */
  dirtyOf: (todoId: string, board?: string | null) => DirtyPatch | undefined;
  add: (note: Omit<PendingNote, "landed">) => void;
  /** The save succeeded: refresh the board and let the tile go when the new notes have arrived. */
  land: (id: number) => void;
  /** Record optimistic card fields for an in-flight save on an existing card. Pass `board` for board-scoped pin/frame/size. */
  patch: (todoId: string, opId: number, fields: DirtyPatch, board?: string | null) => void;
  /** Mark a dirty card save as succeeded; holds the patch until the confirming refresh commits. */
  landDirty: (opId: number, refresh?: boolean) => void;
  /** Revert a failed or cancelled dirty card save immediately. */
  dropDirty: (opId: number) => void;
};

const EMPTY_DIRTY: ReadonlyMap<string, DirtyPatch> = new Map();
const Context = createContext<Pending>({
  notes: [],
  dirty: EMPTY_DIRTY,
  dirtyOf: () => undefined,
  add: () => {},
  land: () => {},
  patch: () => {},
  landDirty: () => {},
  dropDirty: () => {},
});
export const usePendingNotes = () => useContext(Context);

/**
 * Tracks new notes and dirty edits to existing notes while their saves and confirming refreshes are in flight.
 * Failed, uncertain, or account-switched saves drop out immediately; Save activity handles recovery.
 */
export function PendingNotesProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const owner = useOperationOwner();
  const operations = useOperations();
  const accountId = owner.getAccountId();
  const [seenAccount, setSeenAccount] = useState(accountId);
  const [all, setAll] = useState<readonly PendingNote[]>([]);
  const [dirtyEntries, setDirtyEntries] = useState<readonly DirtyEntry[]>([]);
  const entriesRef = useRef<readonly DirtyEntry[]>(dirtyEntries);
  // Handlers write the ref themselves for an instant read; this brings it level with what a render committed (an account switch or a finished refresh), before anything else can run.
  useLayoutEffect(() => { entriesRef.current = dirtyEntries; }, [dirtyEntries]);
  const [refreshing, start] = useTrackedTransition();
  const [wasRefreshing, setWasRefreshing] = useState(false);
  // Clear all pending/landed notes and dirty patches immediately on account switch so nothing crosses accounts.
  if (seenAccount !== accountId) {
    setSeenAccount(accountId);
    if (all.length > 0) setAll([]);
    if (dirtyEntries.length > 0) {
      setDirtyEntries([]);
    }
  }
  if (refreshing !== wasRefreshing) {
    setWasRefreshing(refreshing);
    if (!refreshing) {
      setAll((current) => current.filter((note) => !note.landed));
      const kept = dirtyEntries.filter((entry) => !entry.landed || entry.deferred);
      setDirtyEntries(kept);
    }
  }

  // Keep landed tiles intact until the refresh-completion cleanup prunes them.
  const add = useCallback((note: Omit<PendingNote, "landed">) => setAll((current) => [...current, { ...note, landed: false }]), []);
  const land = useCallback((id: number) => {
    setAll((current) => current.map((note) => note.id === id ? { ...note, landed: true } : note));
    start(() => router.refresh());
  }, [router, start]);

  const patch = useCallback((todoId: string, opId: number, fields: DirtyPatch, board?: string | null) => {
    const next = [...entriesRef.current.filter((entry) => entry.opId !== opId), { opId, todoId, fields, ...(board !== undefined && { board }), landed: false, deferred: false }];
    entriesRef.current = next;
    setDirtyEntries(next);
  }, []);
  const landDirty = useCallback((opId: number, refresh = true) => {
    const next = entriesRef.current.map((entry) => {
      if (entry.opId === opId) return { ...entry, landed: true, deferred: !refresh };
      // A confirming refresh refreshes the entire page, releasing all previously deferred successes across all cards.
      if (refresh && entry.deferred) return { ...entry, deferred: false };
      return entry;
    });
    entriesRef.current = next;
    setDirtyEntries(next);
    if (refresh) start(() => router.refresh());
  }, [router, start]);
  const dropDirty = useCallback((opId: number) => {
    const remaining = entriesRef.current.filter((entry) => entry.opId !== opId);
    const hasDeferred = remaining.some((entry) => entry.deferred);
    const next = hasDeferred ? remaining.map((entry) => (entry.deferred ? { ...entry, deferred: false } : entry)) : remaining;
    entriesRef.current = next;
    setDirtyEntries(next);
    if (hasDeferred) start(() => router.refresh());
  }, [router, start]);

  // Shown while its save runs, and once saved until the refresh has brought the saved notes, so it is replaced without a flash.
  // One whose save failed, is unsure, or is gone (a change of account) leaves no tile.
  const sameAccount = seenAccount === accountId;
  const notes = useMemo(
    () => sameAccount ? all.filter((note) => note.landed ? refreshing : operations.some((operation) => operation.id === note.id && operation.status === "pending")) : [],
    [sameAccount, all, operations, refreshing],
  );
  const activeDirty = useMemo(
    () => sameAccount ? dirtyEntries.filter((entry) => entry.landed ? (entry.deferred || refreshing) : operations.some((operation) => operation.id === entry.opId && operation.status === "pending")) : [],
    [sameAccount, dirtyEntries, operations, refreshing],
  );
  const dirty = useMemo(() => {
    if (activeDirty.length === 0) return EMPTY_DIRTY;
    const merged = new Map<string, DirtyPatch>();
    for (const entry of activeDirty) {
      merged.set(entry.todoId, { ...merged.get(entry.todoId), ...entry.fields });
    }
    return merged;
  }, [activeDirty]);
  const dirtyOf = useCallback((todoId: string, board: string | null = null) => {
    let result: DirtyPatch | undefined;
    for (const entry of activeDirty) {
      if (entry.todoId !== todoId) continue;
      if (entry.board !== undefined && entry.board !== board) continue;
      result = result ? { ...result, ...entry.fields } : { ...entry.fields };
    }
    return result;
  }, [activeDirty]);

  const value = useMemo(() => ({ notes, dirty, dirtyOf, add, land, patch, landDirty, dropDirty }), [notes, dirty, dirtyOf, add, land, patch, landDirty, dropDirty]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

const SPARKLES = [
  { top: "14%", left: "16%", size: 12, delay: "0s" },
  { top: "20%", left: "78%", size: 10, delay: "0.35s" },
  { top: "54%", left: "86%", size: 13, delay: "0.7s" },
  { top: "68%", left: "24%", size: 10, delay: "0.2s" },
  { top: "40%", left: "52%", size: 9, delay: "0.55s" },
] as const;

/** Twinkling glitter overlay clipped inside a syncing card. */
export function SyncGlitter() {
  return (
    <span aria-hidden className="sync-glitter">
      {SPARKLES.map((s, i) => (
        <PaperArt.Sparkle key={i} className="sync-star" style={{ top: s.top, left: s.left, width: s.size, height: s.size, animationDelay: s.delay }} />
      ))}
    </span>
  );
}

/** In-flow bottom-center syncing pill with the app's turning hourglass, inside the card and clear of text, stickers, and pins. */
export function SyncCue() {
  return (
    <span aria-hidden data-testid="sync-cue" className="sync-cue">
      <PaperArt.SyncGlass className="sync-cue-glass" />
    </span>
  );
}

/** Shows pending note tiles on an otherwise empty board, replacing the empty-state note while a new card is saving. */
export function EmptyBoard({ board, children }: { board: string | null; children: React.ReactNode }) {
  const { notes } = usePendingNotes();
  if (!notes.some((note) => note.board === board)) return <>{children}</>;
  return (
    <ul className="bricks grid grid-cols-2 items-start gap-x-6 gap-y-8 pt-8 sm:grid-cols-3 sm:gap-x-10 sm:gap-y-9 lg:grid-cols-4">
      <PendingNoteTiles board={board} />
    </ul>
  );
}

/** The tiles for the notes of this board that are still being saved, drawn crisp with a syncing cue. */
export function PendingNoteTiles({ board }: { board: string | null }) {
  const { notes } = usePendingNotes();
  return notes.filter((note) => note.board === board).map((note) => (
    <li key={note.id} data-testid="note-saving" data-id={undefined} aria-busy="true" className="list-none">
      <div data-color={note.color} data-paper={note.paper} data-framed={note.frame ? "" : undefined} className="note saving-tile relative flex min-h-13 items-center px-4 py-3">
        <FrameMark frame={note.frame} />
        <SyncGlitter />
        <span dir="auto" className="min-w-0 font-hand text-xl leading-7 break-words"><Rich text={note.title} /></span>
        <SyncCue />
      </div>
    </li>
  ));
}
