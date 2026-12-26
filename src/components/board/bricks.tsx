"use client";

import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import { closestCenter, DndContext, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors, DragOverlay, type DragEndEvent, type DragMoveEvent, type DragStartEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { arrangeOrder, sendArrangement } from "@/lib/form-operations/board-arrange-client";
import { useBackgroundSave } from "@/components/saving/use-background-save";
import { sendPin, pinScope } from "@/lib/form-operations/todo-pin-client";
import { moveNote } from "@/lib/todos/order";
import { quiet, smallIconButton } from "@/components/ui/buttons";
import { useNarrowed } from "./filters";
import { useLocale, useTranslations } from "next-intl";
import { directionOf } from "@/i18n/locales";
import { Icon } from "@/components/ui/icon";
import { Rich } from "@/components/ui/rich";
import { PendingNoteTiles, usePendingNotes } from "@/components/card/pending-notes";
import { useOperationOwner } from "@/components/saving/operation-provider";
import { useBoardSelection } from "./board-selection";

// Rows this fine let a note take just the height it needs.
const ROW = 4;

/** Whether the notes can be dragged now: not while a filter is on, so nothing moves past a note that is hidden. */
const Arranging = createContext(false);
export const useArranging = () => useContext(Arranging);

/**
 * The note being dragged while it is over the other side of the pinned line: dropping pins it, or unpins it, and unpinning a
 * subtask takes it off the board.
 */
export type Crossing = { id: string; kind: "pin" | "unpin" | "leave" };
const Over = createContext<Crossing | null>(null);
export const useCrossing = () => useContext(Over);

/** Pins or unpins a note from the board and says so, with Undo. Outside the board it just does it. */
const Pinning = createContext<(todo: { id: string; title: string }, pinned: boolean) => void>(() => {});
export const usePin = () => useContext(Pinning);

type Item = { id: string; title: string; node: React.ReactNode };

/**
 * A grid of notes laid like bricks: each one sits right under the one above it, whatever its neighbours' height.
 * The notes still to do can be dragged into an order of the person's own.
 */
export function Bricks({ items, active, custom, pinned, leaves, board, guest = false, fixed = false }: { items: Item[]; active: string[]; custom: string[]; pinned: string[]; leaves: string[]; board: string | null; guest?: boolean; fixed?: boolean }) {
  const t = useTranslations("board");
  const operationsText = useTranslations("formOperations");
  const save = useBackgroundSave();
  const pendingNotes = usePendingNotes();
  const operationOwner = useOperationOwner();
  const locale = useLocale();
  const list = useRef<HTMLUListElement>(null);
  const filtering = useNarrowed();
  // In select mode a press chooses a note, so nothing is dragged.
  const { selecting, start: select } = useBoardSelection();
  // What is shown while a drag is being saved. It follows the server again as soon as that sends a new order.
  const [order, setOrder] = useState(active);
  const [from, setFrom] = useState(active.join());
  if (from !== active.join()) {
    setFrom(active.join());
    setOrder(active);
  }
  const [crossing, setCrossing] = useState<Crossing | null>(null);
  const [toast, setToast] = useState<{ text: string; undo: () => void } | null>(null);
  const across = useRef(false);
  // The order when the drag began, and a picture of the note being carried. The notes are re-laid live, so the grid shows just what dropping will give.
  const startOrder = useRef<string[]>([]);
  const swapped = useRef<{ x: number; y: number } | null>(null);
  const [carried, setCarried] = useState<{ html: string; width: number } | null>(null);
  const pinnedIds = useMemo(() => {
    const set = new Set(pinned);
    for (const id of items.map((i) => i.id)) {
      const p = pendingNotes.dirtyOf(id, board)?.pinned;
      if (p === true) set.add(id);
      else if (p === false) set.delete(id);
    }
    return set;
  }, [pinned, items, pendingNotes, board]);
  const crossingOf = (id: string): Crossing | null => {
    if (!across.current) return null;
    return { id, kind: !pinnedIds.has(id) ? "pin" : leaves.includes(id) ? "leave" : "unpin" };
  };
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(timer);
  }, [toast]);
  // Without an id of its own dnd-kit numbers its accessibility text with a counter that differs between server and browser.
  const dndId = useId();
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 350, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Letting go over a link is a click on it. dnd-kit keeps the app from seeing it, which leaves the browser to follow the link itself.
  const swallowClick = (id: string) => {
    const stop = (e: Event) => {
      if (e.target instanceof Element && e.target.closest(`[data-id="${id}"]`)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener("click", stop, { capture: true, once: true });
    setTimeout(() => document.removeEventListener("click", stop, true), 100);
  };

  const begin = ({ active: dragged }: DragStartEvent) => {
    startOrder.current = order;
    swapped.current = null;
    // The last drop's message would sit where the warning for this drag shows.
    setToast(null);
    const li = list.current?.querySelector<HTMLElement>(`li[data-id="${dragged.id}"]`);
    if (li) setCarried({ html: li.outerHTML.replace(/ (data-testid|data-id|id)="[^"]*"/g, ""), width: li.offsetWidth });
  };
  // A note that makes room changes the layout under the pointer, and a different note can end up there. Without a pause the two arrangements would swap back and forth, so after a change the pointer has to move on a little before the next one.
  const hover = ({ active: dragged, over, delta }: DragMoveEvent) => {
    const from = startOrder.current;
    const id = String(dragged.id);
    if (over?.id === dragged.id) return;
    if (!over) return;
    const last = swapped.current;
    if (last && Math.hypot(delta.x - last.x, delta.y - last.y) < 28) return;
    const next = arrayMove(order, order.indexOf(id), order.indexOf(String(over.id)));
    if (next.join() === order.join()) return;
    const others = from.filter((x) => x !== id && pinnedIds.has(x)).length;
    across.current = pinnedIds.has(id) ? next.indexOf(id) > others : next.indexOf(id) < others;
    swapped.current = { x: delta.x, y: delta.y };
    setOrder(next);
  };
  // An arrangement goes as a tracked save, so the board stays usable, and a page that opens meanwhile does not wait for it.
  const send = (ids: string[], change?: { id: string; pinned: boolean }) => {
    const errors = { authentication: operationsText("authenticationError"), rejected: operationsText("saveError") };
    const scope = `board-arrange:${board ?? "default"}`;
    const op = save({
      scope,
      label: t("arranging"),
      authenticationError: errors.authentication,
      order: arrangeOrder(board),
      repeatable: true,
      refresh: !change,
      send: (token) => sendArrangement({ ids, change, board, guest }, token, locale, errors),
      after: change ? (result) => {
        if (result.status === "succeeded") pendingNotes.landDirty(op.id, !operationOwner.getSnapshot().some((o) => o.scope === scope && o.status === "pending"));
        else { pendingNotes.dropDirty(op.id); setOrder(active); }
      } : undefined,
    });
    if (change) pendingNotes.patch(change.id, op.id, { pinned: change.pinned }, board);
  };
  const pin = (note: { id: string; title: string }, next: boolean) => {
    const was = custom;
    const prevOrder = order;
    const errors = { authentication: operationsText("authenticationError"), rejected: operationsText("saveError") };
    const scope = pinScope(note.id);
    const op = save({
      scope,
      label: t(next ? "pinned" : "unpinned", { title: note.title }),
      authenticationError: errors.authentication,
      order: arrangeOrder(board),
      repeatable: true,
      refresh: false,
      send: (token) => sendPin(note.id, next, board, token, locale, errors),
      after: (result) => {
        if (result.status === "succeeded") pendingNotes.landDirty(op.id, !operationOwner.getSnapshot().some((o) => o.scope === scope && o.status === "pending"));
        else { pendingNotes.dropDirty(op.id); setOrder(prevOrder); }
      },
    });
    pendingNotes.patch(note.id, op.id, { pinned: next }, board);
    const rest = order.filter((id) => id !== note.id);
    if (!next && leaves.includes(note.id)) {
      setOrder(rest);
    } else {
      const pinnedRest = rest.filter((id) => pinnedIds.has(id));
      const unpinnedRest = rest.filter((id) => !pinnedIds.has(id));
      setOrder([...pinnedRest, note.id, ...unpinnedRest]);
    }
    const text = `${next ? t("pinned", { title: note.title }) : t("unpinned", { title: note.title })}${!next && leaves.includes(note.id) ? ` ${t("leftBoard")}` : ""}`;
    setToast({
      text,
      undo: () => {
        setToast(null);
        setOrder(was);
        send(was, { id: note.id, pinned: !next });
      },
    });
  };
  const done = () => {
    setCarried(null);
    across.current = false;
    setCrossing(null);
  };
  const dropped = ({ active: dragged }: DragEndEvent) => {
    swallowClick(String(dragged.id));
    const was = across.current;
    done();
    const from = startOrder.current;
    const id = String(dragged.id);
    // The notes are already laid out as the drop will leave them, so the order shown is the order to save.
    const there = order;
    if (!was && there.join() === from.join()) {
      setOrder(from);
      return;
    }
    // The note goes before the one now after it, so what is saved is what the drag showed.
    const before = there[there.indexOf(id) + 1] ?? null;
    const wasPinned = pinnedIds.has(id);
    const after = new Set(pinnedIds);
    if (was && wasPinned) after.delete(id);
    if (was && !wasPinned) after.add(id);
    const next = moveNote(from, after, id, before);
    const change = was ? { id, pinned: !wasPinned } : undefined;
    const title = items.find((i) => i.id === id)?.title ?? "";
    setOrder(next);
    send(next, change);
    if (change) setToast({ text: change.pinned ? t("pinned", { title }) : t("unpinned", { title }), undo: () => { setToast(null); setOrder(custom); send(custom, { id, pinned: wasPinned }); } });
  };

  // On a touch screen a finger held still on a note picks it up, as for a drag; let go without moving, it is selected. Moving drags it as before.
  useEffect(() => {
    const ul = list.current;
    if (!ul || selecting) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let at: { x: number; y: number; id: string; li: HTMLElement } | null = null;
    let held = false;
    const reset = () => {
      clearTimeout(timer);
      at?.li.removeAttribute("data-held");
      at = null;
      held = false;
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || !e.isPrimary || !(e.target instanceof Element)) return;
      const li = e.target.closest<HTMLElement>("li[data-id]");
      if (!li || !ul.contains(li)) return;
      reset();
      at = { x: e.clientX, y: e.clientY, id: li.dataset.id!, li };
      // The same hold and tolerance as the drag, so one gesture can't be both.
      timer = setTimeout(() => {
        held = true;
        li.setAttribute("data-held", "");
        navigator.vibrate?.(10);
      }, 350);
    };
    const move = (e: PointerEvent) => {
      if (at && Math.hypot(e.clientX - at.x, e.clientY - at.y) > 8) reset();
    };
    const up = (e: PointerEvent) => {
      if (!at || e.pointerType !== "touch") return;
      const { id } = at;
      if (held) {
        // The tap that ends the hold must not open the note or press its buttons.
        const stop = (c: Event) => { c.preventDefault(); c.stopPropagation(); };
        document.addEventListener("click", stop, { capture: true, once: true });
        setTimeout(() => document.removeEventListener("click", stop, true), 600);
        select(id);
      }
      reset();
    };
    // A long press would also bring up the browser's own menu for the note's link.
    const menu = (e: Event) => { if (held) e.preventDefault(); };
    ul.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", reset);
    ul.addEventListener("contextmenu", menu);
    return () => {
      reset();
      ul.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", reset);
      ul.removeEventListener("contextmenu", menu);
    };
  }, [selecting, select]);

  // Notes slide to their new places, from where they were, instead of jumping.
  const places = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    const ul = list.current;
    if (!ul) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const now = new Map<string, { x: number; y: number }>();
    for (const li of ul.children as HTMLCollectionOf<HTMLElement>) {
      const id = li.dataset.id;
      if (!id || !li.offsetHeight) continue;
      const at = { x: li.offsetLeft, y: li.offsetTop };
      now.set(id, at);
      const was = places.current.get(id);
      if (!calm && was && (Math.abs(was.x - at.x) > 1 || Math.abs(was.y - at.y) > 1)) {
        li.animate([{ transform: `translate(${was.x - at.x}px, ${was.y - at.y}px)` }, { transform: "translate(0, 0)" }], { duration: 220, easing: "cubic-bezier(0.2, 0, 0, 1)" });
      }
    }
    places.current = now;
  }, [order, items]);

  useLayoutEffect(() => {
    const ul = list.current;
    if (!ul) return;
    const fit = (li: HTMLElement) => {
      // Not laid out: hidden by a filter, or inside a closed section.
      if (!li.offsetHeight) return;
      li.style.gridRowEnd = `span ${Math.ceil((li.offsetHeight + parseFloat(getComputedStyle(li).marginBottom)) / ROW)}`;
    };
    const sizes = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target as HTMLElement)));
    const watch = () => {
      sizes.disconnect();
      for (const li of ul.children) {
        fit(li as HTMLElement);
        sizes.observe(li);
      }
    };
    watch();
    ul.dataset.bricks = "";
    // A note that moved changes the order of the children, and so which rows each spans.
    const added = new MutationObserver(watch);
    added.observe(ul, { childList: true });
    return () => {
      sizes.disconnect();
      added.disconnect();
    };
  }, []);

  const byId = new Map(items.map((i) => [i.id, i.node]));
  const unpinnedLeaves = new Set(leaves.filter((id) => pendingNotes.dirtyOf(id, board)?.pinned === false));
  const shown = [...order, ...items.map((i) => i.id).filter((id) => !order.includes(id))].filter((id) => !unpinnedLeaves.has(id));
  return (
    <Arranging.Provider value={!filtering && !fixed && !selecting}>
      <Pinning.Provider value={pin}>
      <Over.Provider value={crossing}>
      <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragStart={begin} onDragMove={(e) => { hover(e); setCrossing(crossingOf(String(e.active.id))); }} onDragEnd={dropped} onDragCancel={(e) => { swallowClick(String(e.active.id)); setOrder(startOrder.current); done(); }}>
        <SortableContext items={order} strategy={() => null} disabled={filtering || fixed || selecting}>
          <ul ref={list} className="bricks grid grid-cols-2 items-start gap-x-6 gap-y-8 pt-8 sm:grid-cols-3 sm:gap-x-10 sm:gap-y-9 lg:grid-cols-4">
            <PendingNoteTiles board={board} />
            {shown.map((id) => byId.get(id))}
          </ul>
        </SortableContext>
        <DragOverlay dropAnimation={null}>
          {carried && <div aria-hidden style={{ width: carried.width }} className="carried pointer-events-none list-none opacity-95 *:!m-0" dangerouslySetInnerHTML={{ __html: carried.html }} />}
        </DragOverlay>
      </DndContext>
      </Over.Provider>
      </Pinning.Provider>
      {crossing && (
        <>
          <style>{`li[data-testid="todo"][data-pinned="${crossing.kind === "pin" ? "true" : "false"}"]{outline:2px dashed ${crossing.kind === "leave" ? "#d97706" : "#059669"}80;outline-offset:5px;border-radius:12px}`}</style>
          <div role="status" dir={directionOf(locale)} data-testid="crossing-banner" data-kind={crossing.kind} className={`fixed inset-x-3 top-20 z-50 mx-auto flex w-fit max-w-md items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-medium shadow-lg ${crossing.kind === "leave" ? "border-amber-500/40 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100" : "border-emerald-500/40 bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100"}`}>
            <Icon e="📌" className="text-xl" />
            <span>
              {crossing.kind === "pin" && t("dropPin")}
              {crossing.kind === "unpin" && t("dropUnpin")}
              {crossing.kind === "leave" && t("dropLeave")}
            </span>
          </div>
        </>
      )}
      {toast && (
        <div role="status" dir={directionOf(locale)} data-testid="drop-toast" className="fixed inset-x-3 bottom-5 z-50 mx-auto flex min-h-12 w-fit max-w-md items-center gap-2 rounded-xl bg-foreground py-1 pe-1 ps-4 text-sm text-background shadow-lg">
          <span className="min-w-0 truncate"><Rich text={toast.text} /></span>
          <button type="button" onClick={toast.undo} className={`${quiet} !min-h-11 underline`}>{t("undo")}</button>
          <button type="button" onClick={() => setToast(null)} aria-label={t("dismiss")} data-tooltip={t("dismiss")} className={smallIconButton}>✕</button>
        </div>
      )}
    </Arranging.Provider>
  );
}
