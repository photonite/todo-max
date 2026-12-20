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

type Pending = {
  notes: readonly PendingNote[];
  add: (note: Omit<PendingNote, "landed">) => void;
  /** The save succeeded: refresh the board and let the tile go when the new notes have arrived. */
  land: (id: number) => void;
};

const Context = createContext<Pending>({ notes: [], add: () => {}, land: () => {} });
export const usePendingNotes = () => useContext(Context);

/**
 * New notes that are still being saved. The form is already closed, so the board shows each as a tile in its place.
 * One whose save does not succeed goes at once; the save activity note says so and offers Recover draft.
 */
export function PendingNotesProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const operations = useOperations();
  const [all, setAll] = useState<readonly PendingNote[]>([]);
  const [refreshing, start] = useTrackedTransition();

  // Left over ones (failed, unsure, or finished and refreshed) are dropped whenever a new one comes in.
  const add = useCallback((note: Omit<PendingNote, "landed">) => setAll((current) => [...current.filter((entry) => !entry.landed), { ...note, landed: false }]), []);
  const land = useCallback((id: number) => {
    setAll((current) => current.map((note) => note.id === id ? { ...note, landed: true } : note));
    start(() => router.refresh());
  }, [router, start]);

  // Shown while its save runs, and once saved until the refresh has brought the saved notes, so it is replaced without a flash.
  // One whose save failed, is unsure, or is gone (a change of account) leaves no tile.
  const notes = useMemo(
    () => all.filter((note) => note.landed ? refreshing : operations.some((operation) => operation.id === note.id && operation.status === "pending")),
    [all, operations, refreshing],
  );
  const value = useMemo(() => ({ notes, add, land }), [notes, add, land]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** The tiles for the notes of this board that are still being saved, drawn like the notes they will become, faded and breathing. */
export function PendingNoteTiles({ board }: { board: string | null }) {
  const { notes } = usePendingNotes();
  return notes.filter((note) => note.board === board).map((note) => (
    <li key={note.id} data-testid="note-saving" data-id={undefined} aria-busy="true" className="list-none">
      <div data-color={note.color} data-paper={note.paper} data-framed={note.frame ? "" : undefined} className="note saving-tile relative flex min-h-13 items-center px-4 py-3">
        <FrameMark frame={note.frame} />
        <span dir="auto" className="min-w-0 font-hand text-xl leading-7 break-words"><Rich text={note.title} /></span>
      </div>
    </li>
  ));
}
