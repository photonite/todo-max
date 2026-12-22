"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { Kind } from "@/lib/todos/kinds";
import type { Color, Frame, Paper, Size } from "@/lib/todos/notes";
import { useTrackedTransition } from "./fetch-activity";
import { useOperations } from "./operation-provider";
import { FrameMark } from "./frame";
import { Rich } from "./rich";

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
  landed: boolean;
};

type Pending = {
  notes: readonly PendingNote[];
  dirty: ReadonlyMap<string, DirtyPatch>;
  add: (note: Omit<PendingNote, "landed">) => void;
  /** The save succeeded: refresh the board and let the tile go when the new notes have arrived. */
  land: (id: number) => void;
  /** Record optimistic card fields for an in-flight save on an existing card. */
  patch: (todoId: string, opId: number, fields: DirtyPatch) => void;
  /** Mark a dirty card save as succeeded; holds the patch until the confirming refresh commits. */
  landDirty: (opId: number, refresh?: boolean) => void;
  /** Revert a failed or cancelled dirty card save immediately. */
  dropDirty: (opId: number) => void;
};

const EMPTY_DIRTY: ReadonlyMap<string, DirtyPatch> = new Map();
const Context = createContext<Pending>({
  notes: [],
  dirty: EMPTY_DIRTY,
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
  const operations = useOperations();
  const [all, setAll] = useState<readonly PendingNote[]>([]);
  const [dirtyEntries, setDirtyEntries] = useState<readonly DirtyEntry[]>([]);
  const [refreshing, start] = useTrackedTransition();
  const [wasRefreshing, setWasRefreshing] = useState(false);
  if (refreshing !== wasRefreshing) {
    setWasRefreshing(refreshing);
    if (!refreshing) {
      setAll((current) => current.filter((note) => !note.landed));
      setDirtyEntries((current) => current.filter((entry) => !entry.landed));
    }
  }

  // Left over ones (failed, unsure, or finished and refreshed) are dropped whenever a new one comes in.
  const add = useCallback((note: Omit<PendingNote, "landed">) => setAll((current) => [...current.filter((entry) => !entry.landed), { ...note, landed: false }]), []);
  const land = useCallback((id: number) => {
    setAll((current) => current.map((note) => note.id === id ? { ...note, landed: true } : note));
    start(() => router.refresh());
  }, [router, start]);

  const patch = useCallback((todoId: string, opId: number, fields: DirtyPatch) => {
    setDirtyEntries((current) => [...current.filter((entry) => entry.opId !== opId), { opId, todoId, fields, landed: false }]);
  }, []);
  const landDirty = useCallback((opId: number, refresh = true) => {
    setDirtyEntries((current) => current.map((entry) => entry.opId === opId ? { ...entry, landed: true } : entry));
    if (refresh) start(() => router.refresh());
  }, [router, start]);
  const dropDirty = useCallback((opId: number) => {
    setDirtyEntries((current) => current.filter((entry) => entry.opId !== opId));
  }, []);

  // Shown while its save runs, and once saved until the refresh has brought the saved notes, so it is replaced without a flash.
  // One whose save failed, is unsure, or is gone (a change of account) leaves no tile.
  const notes = useMemo(
    () => all.filter((note) => note.landed ? refreshing : operations.some((operation) => operation.id === note.id && operation.status === "pending")),
    [all, operations, refreshing],
  );
  const dirty = useMemo(() => {
    const active = dirtyEntries.filter((entry) => entry.landed ? refreshing : operations.some((operation) => operation.id === entry.opId && operation.status === "pending"));
    if (active.length === 0) return EMPTY_DIRTY;
    const merged = new Map<string, DirtyPatch>();
    for (const entry of active) {
      merged.set(entry.todoId, { ...merged.get(entry.todoId), ...entry.fields });
    }
    return merged;
  }, [dirtyEntries, operations, refreshing]);

  const value = useMemo(() => ({ notes, dirty, add, land, patch, landDirty, dropDirty }), [notes, dirty, add, land, patch, landDirty, dropDirty]);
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
        <svg key={i} viewBox="0 0 24 24" className="sync-star" style={{ top: s.top, left: s.left, width: s.size, height: s.size, animationDelay: s.delay }}>
          <path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6Z" fill="currentColor" />
        </svg>
      ))}
    </span>
  );
}

/** In-flow bottom-center syncing pill with the app's turning hourglass, inside the card and clear of text, stickers, and pins. */
export function SyncCue() {
  return (
    <span aria-hidden data-testid="sync-cue" className="sync-cue">
      <svg viewBox="0 0 24 24" className="sync-cue-glass" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 3h12M6 21h12M7.5 3c0 4.5 2.5 6.5 4.5 9-2 2.5-4.5 4.5-4.5 9M16.5 3c0 4.5-2.5 6.5-4.5 9 2 2.5 4.5 4.5 4.5 9" />
        <path className="sync-cue-sand" d="M9.8 19.5h4.4M10 7h4" fill="currentColor" />
      </svg>
    </span>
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
