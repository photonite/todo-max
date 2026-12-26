"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { randomColor, type Color } from "../../../lib/todos/notes";
import type { Kind } from "../../../lib/todos/kinds";
import { Sheet, useSheet } from "@/app/_components/ui/sheet";
import { clearFilters } from "@/app/_components/board/filters";
import { TodoForm } from "./todo-form";
import { useTrackedRouter } from "@/app/_components/saving/fetch-activity";
import { boardHref, todoHref } from "../../../lib/todos/boards";
import { usePendingNotes } from "./pending-notes";
import { freshSeeds, OPEN_FRESH, type Seed } from "@/app/_components/ui/seed";
import { useOperationOwner } from "@/app/_components/saving/operation-provider";
import { Mark } from "@/app/_components/ui/wordmark";
import type { NewNoteDraft } from "../../../lib/form-operations/note-draft";

// The color of the sheet on top of the pad, which is the color of the next todo.
let next: Color | null = null;
const listeners = new Set<() => void>();
function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}
const current = () => (next ??= randomColor());
function turn() {
  next = randomColor();
  listeners.forEach((f) => f());
}

const sheet = "note absolute inset-0";

export function NewTodoDialog({ board, shared, color, initial, onClose, onSaved, onOperationSaved }: {
  board: string | null; shared: boolean; color: Color; initial?: NewNoteDraft;
  onClose: () => void; onSaved?: () => void; onOperationSaved?: () => void;
}) {
  const t = useTranslations("newTodo");
  const uid = useId();
  // "Write another" keeps the sheet and puts a fresh draft on it: a new round is a new form, with nothing left from the last one.
  const [round, setRound] = useState(0);
  const [kind, setKind] = useState<Kind | undefined>(initial?.kind);
  const scope = `note-create:${uid}:${round}`;
  // The cards that were stuck to be opened, so one that fails to save clears only its own waiting page.
  const opening = useRef(new Map<number, string>());
  const router = useTrackedRouter();
  const pending = usePendingNotes();
  const owner = useOperationOwner();
  const active = useRef(true);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  function close() {
    active.current = false;
    onClose();
  }
  function saved() {
    close();
    onSaved?.();
  }

  return (
    <Sheet title={t("label")} bare closeAt="top-[3.25rem] end-9 z-30" onClose={close}>
      <TodoForm
        key={round}
        focusTitle={round > 0}
        initial={round === 0 && initial ? initial : { title: "", description: "", dueDate: "", color, kind }}
        chooseKind
        submitLabel={t("submit")}
        tracked={{
          type: "create", scope, board, shared, active, onOperationSaved,
          // The form is done once it is sent, and the note shows on the board while it saves. The card's own screen
          // opens at once, drawn from what was written, only when it was stuck to be opened.
          onSubmitted: ({ operation, id, values, mode }) => {
            const me = owner.getAccountId() ?? "";
            const seed: Seed = {
              id: id ?? "", me, parent: null, title: values.title.trim(), description: values.description || null, due: values.dueDate || null,
              kind: values.kind, status: values.kind === "todo" ? "open" : null, color: values.color, paper: values.paper, frame: values.frame,
              pinned: false, canStart: false, owner: { id: me, name: "", avatar: null }, people: [], assignees: [], subtasks: [], attachments: [], fresh: true,
            };
            pending.add({ id: operation, board, ...values });
            if (mode === "again") {
              setKind(values.kind);
              setRound((n) => n + 1);
              onSaved?.();
              return;
            }
            saved();
            if (mode !== "open" || !id) return;
            opening.current.set(operation, id);
            freshSeeds.set(id, JSON.stringify(seed));
            // The card is already up as far as the person can tell: it does not lift again.
            document.documentElement.dataset.nav = "opened";
            // Asks the card's page to give the save a moment to land instead of saying the card is not there.
            document.cookie = `fresh-card=${id}; path=/; max-age=30; samesite=lax`;
            // The card takes the form's place in the same render; the page replaces it when it arrives.
            window.dispatchEvent(new CustomEvent(OPEN_FRESH, { detail: { id, home: boardHref(board) } }));
            router.push(todoHref(id, board));
          },
          onSucceeded: pending.land,
          // A card that was not saved has nothing to wait for: its page would hold on for it.
          onFailed: (operation) => {
            const id = opening.current.get(operation);
            if (!id) return;
            document.cookie = "fresh-card=; path=/; max-age=0";
            freshSeeds.delete(id);
          },
        }}
        onCancel={close}
      />
    </Sheet>
  );
}

/** A pad of sticky notes. Taking the top one starts a new todo. With `logo`, on a phone it is the app's mark, since the header has no room for both, and its smile is a plus that turns into a smile while the new note is open. */
export function NewTodo({ board, shared = false, logo = false }: { board: string | null; shared?: boolean; logo?: boolean }) {
  const t = useTranslations("newTodo");
  const [open, setOpen] = useSheet();
  const [tearing, setTearing] = useState<Color | null>(null);
  const color = useSyncExternalStore(subscribe, current, () => "yellow" as Color);
  const saved = useCallback(() => {
    turn();
    // Otherwise the new note might be one the filters hide.
    clearFilters();
  }, []);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setTearing(color);
          setOpen(true);
        }}
        aria-label={t("label")}
        data-tooltip={t("label")}
        className="group relative flex h-12 w-12 shrink-0 -rotate-3 items-center justify-center text-[#262420] active:scale-95"
      >
        {logo && (
          <span aria-hidden data-testid="pad-logo" className="sm:hidden">
            <Mark className="size-11" morph plus={!open} />
          </span>
        )}
        <span aria-hidden className={`absolute inset-1 ${logo ? "max-sm:hidden" : ""}`}>
          <span data-color={color} className={`${sheet} translate-x-[3px] translate-y-[3px] rotate-6 brightness-90`} />
          <span data-color={color} className={`${sheet} translate-x-[1.5px] translate-y-[1.5px] rotate-3 brightness-95`} />
          <span data-color={color} data-testid="pad" className={`${sheet} flex items-center justify-center motion-safe:transition-transform motion-safe:duration-200 group-hover:-translate-y-1 group-hover:-rotate-3`}>
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round"><path d="M12 5.5c-.3 4 .3 9 0 13M5.500 12.300c4-.6 9 .2 13-.3" /></svg>
          </span>
          {tearing && <span data-color={tearing} className={`${sheet} tear pointer-events-none motion-reduce:hidden`} onAnimationEnd={() => setTearing(null)} />}
        </span>
      </button>
      {open && <NewTodoDialog board={board} shared={shared} color={color} onClose={() => setOpen(false)} onSaved={saved} />}
    </>
  );
}
