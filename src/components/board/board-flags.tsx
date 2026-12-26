"use client";

import { LinkPending } from "@/components/saving/fetch-activity";
import { SWITCH_BOARD } from "@/components/card/close-todo";
import { useSwitchTarget } from "./board-switch";
import { useTrackedRouter } from "@/components/saving/fetch-activity";
import Link from "next/link";
import { warmSurface } from "./surface-images";
import { usePathname } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { closestCenter, DndContext, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { useBackgroundSave } from "@/components/saving/use-background-save";
import { boardOrderScope, sendBoardOrder } from "@/lib/form-operations/board-order-client";
import { boardHref, type Board } from "@/lib/todos/boards";
import { ConfirmNote } from "@/components/ui/confirm-note";
import { Sheet, SheetCloseButton, useSheet } from "@/components/ui/sheet";
import type { Suggestion } from "@/lib/sharing/suggestions";
import { BoardSharingPanel, type BoardSharingInfo } from "@/components/sharing/board-sharing-panel";
import { Avatar } from "@/components/ui/avatar";
import { ManageGlyph } from "@/components/ui/glyphs";
import { Rich } from "@/components/ui/rich";
import { useOperationOwner } from "@/components/saving/operation-provider";
import { AddBoardDialog } from "./add-board";
import { BoardEditor, BoardRail, PanelTitle } from "./board-editor";
import { EDIT, SHARE, SHOW } from "./board-name";

/** A small cork board with a few of the board's notes pinned on it: what the panel shows of a board on a wide screen. */
function Mini({ look, surface, tint, people }: { look?: { colors: string[]; count: number }; surface: Board["surface"]; tint: Board["tint"]; people?: BoardSharingInfo["members"] }) {
  const shown = people ? [...people].sort((a, b) => Number(b.role === "owner") - Number(a.role === "owner")).slice(0, 3) : [];
  const mini = (look?.colors ?? []).slice(0, 8);
  return (
    <span aria-hidden data-surface={surface} data-tint={tint} className="mini">
      {mini.map((color, i) => (
        <span key={i} data-color={color} className="mini-note" />
      ))}
      {look && look.count > mini.length && <span className="mini-more">+{look.count - mini.length}</span>}
      {people && (
        <>
          <span className="mini-tape" />
          <span className="mini-people">
            {shown.map((person) => (
              <span key={person.id} className="relative -ms-1 first:ms-0 rounded-full ring-1 ring-white">
                <Avatar name={person.name} url={person.avatar} size={14} />
              </span>
            ))}
          </span>
        </>
      )}
    </span>
  );
}
/** The pencil beside a board: it edits that board without opening it. */
function Pencil({ name, onClick, className = "" }: { name: string; onClick: () => void; className?: string }) {
  const t = useTranslations("boards");
  return (
    <button type="button" aria-label={t("edit", { name })} data-tooltip={t("edit", { name })} data-testid="board-edit" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onClick(); }} className={`flag-edit ${className}`}>
      <ManageGlyph className="size-4" />
    </button>
  );
}
/** A board's tile in the panel: pressing it opens the board, the pencil edits it, and dragging it puts it in order. */
function Tile({ board, look, members, open, sortable, peek, touch, onOpen, onEdit }: {
  board: Board; look?: { colors: string[]; count: number }; members: BoardSharingInfo["members"]; open: boolean; sortable: boolean; peek: boolean;
  touch: Record<string, unknown>; onOpen: (e: React.MouseEvent<HTMLAnchorElement>) => void; onEdit: () => void;
}) {
  const key = board.id ?? "default";
  const t = useTranslations("boards");
  // Only the board's images are fetched ahead of pressing it. The page is not: that would be a second request for every switch.
  const warm = () => { if (!open) warmSurface(board.surface); };
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: key, disabled: !sortable });
  const style = { transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined, transition, zIndex: isDragging ? 5 : undefined };
  return (
    <div ref={setNodeRef} style={style} data-color={board.color} data-dragging={isDragging || undefined} className="flag-item">
      <Link
        href={boardHref(board.id)}
        prefetch={false}
        scroll={false}
        onPointerEnter={warm}
        onFocus={warm}
        onClick={onOpen}
        aria-current={open ? "page" : undefined}
        aria-label={board.isShared ? t("sharedBoardName", { name: board.name }) : open ? undefined : board.name}
        data-tooltip={board.isShared ? t("sharedBoardName", { name: board.name }) : board.name}
        data-open={open ? "true" : undefined}
        data-peek={peek ? "true" : undefined}
        data-color={board.color}
        data-testid="board-flag"
        data-board={key}
        className="flag"
        {...touch}
        {...(sortable ? { "aria-describedby": attributes["aria-describedby"], "aria-roledescription": attributes["aria-roledescription"], ...listeners } : {})}
      >
        <LinkPending />
        <Mini look={look} surface={board.surface} tint={board.tint} people={board.isShared ? members : undefined} />
        <span dir="auto" className="flag-name"><Rich text={board.name} /></span>
      </Link>
      {/* One button, whatever the person can do: it opens the board's panel, to look at it, edit it or share it. */}
      {!board.unsorted && <Pencil name={board.name} onClick={onEdit} />}
    </div>
  );
}

/**
 * The person's boards: on a wide screen a panel of colored paper strips under the name in the header, on a phone flags
 * along the bottom. With only the default board they are that board and a tile for adding another.
 */
export function BoardFlags({ boards, looks = {}, sharing = {}, userId, userEmail = "", suggestions = [] }: { boards: Board[]; looks?: Record<string, { colors: string[]; count: number; total?: number; done?: number }>; sharing?: Record<string, BoardSharingInfo>; userId: string; userEmail?: string; suggestions?: Suggestion[] }) {
  const t = useTranslations("boards");
  const operationsText = useTranslations("formOperations");
  const leaveText = useTranslations("leave");
  const locale = useLocale();
  const owner = useOperationOwner();
  const router = useTrackedRouter();
  const save = useBackgroundSave();
  const switching = useSwitchTarget();
  useLayoutEffect(() => { owner.initializeAccount(userId); }, [owner, userId]);
  // The open board is in the address. Under an open todo the address says nothing about it, so the last one stays.
  const path = usePathname();
  const target = /^\/b\/(unsorted|[0-9a-f-]{36})/i.exec(path)?.[1] ?? (path === "/" ? null : undefined);
  const [current, setCurrent] = useState<string | null>(target ?? null);
  if (target !== undefined && target !== current) setCurrent(target);
  // Where the name in the header is: on a wide screen the boards come down from there.
  const [anchor, setAnchor] = useState<{ x: number; y: number }>();
  const [peek, setPeek] = useState<string | null>(null);
  // The strip is out of sight until the pointer comes near its edge, a finger taps the hint, or the keyboard reaches it.
  const [shown, setShown] = useState(false);
  const away = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The touch that brings the strip out must not also press what comes out under the finger.
  const opened = useRef(0);
  const phone = () => window.matchMedia("(max-width: 639px)").matches;
  const show = () => {
    clearTimeout(away.current);
    setShown(true);
  };
  const hide = (after: number) => {
    clearTimeout(away.current);
    away.current = setTimeout(() => setShown(false), after);
  };
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const peekTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The board being edited: its id, `null` for the default one, `undefined` when none is.
  const [managing, setManaging] = useState<{ id: string | null; tab: "info" | "sharing"; generation: number }>();
  const [manageExit, setManageExit] = useState<"close" | "sharing" | "info">();
  const sharingGeneration = useRef(0);
  const sharingDirty = useRef(false);
  useLayoutEffect(() => () => { sharingGeneration.current++; }, []);
  useLayoutEffect(() => owner.subscribe(() => {
    if (owner.getAccountId() !== userId) {
      sharingGeneration.current++;
      setManaging((current) => current?.tab === "sharing" ? undefined : current);
    }
  }), [owner, userId]);
  const edit = (id: string | null) => { clearTimeout(away.current); setShown(false); sharingDirty.current = false; setManaging({ id, tab: "info", generation: ++sharingGeneration.current }); };
  const dndId = useId();
  const dropped = useRef(0);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 350, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates, keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] } }),
  );
  // The default board stays first: only the others are put in order.
  const own = boards.filter((b) => b.id !== null && !b.guest && !b.unsorted).map((b) => b.id!);
  function onDragEnd(e: DragEndEvent) {
    // What is let go of is not also pressed.
    dropped.current = Date.now();
    const from = own.indexOf(String(e.active.id));
    const to = e.over ? own.indexOf(String(e.over.id)) : -1;
    if (from < 0 || to < 0 || from === to) return;
    const next = arrayMove(own, from, to);
    const errors = { authentication: operationsText("authenticationError"), rejected: operationsText("saveError") };
    save({
      scope: boardOrderScope,
      label: t("arranging"),
      authenticationError: errors.authentication,
      order: boardOrderScope,
      repeatable: true,
      send: (token) => sendBoardOrder(next, token, locale, errors),
    });
  }

  // A new board is named on a note in the middle of the screen, like a new todo.
  const [adding, setAdding] = useSheet();

  // The name in the header asks for the flags. The pointer has some way to go to reach them, so they wait a little longer.
  useEffect(() => {
    const onShow = (e: Event) => {
      const at = (e as CustomEvent<{ x: number; y: number; hover: boolean }>).detail;
      // Whatever brought the boards out, the tap that did it must not also land on one of them, or on a note beneath.
      if (!at?.hover) opened.current = Date.now();
      if (at) setAnchor({ x: Math.max(8, Math.min(at.x, window.innerWidth - 17 * 16 - 8)), y: at.y });
      show();
      // A pointer has some way to go to reach them, so they wait a little; a finger has no pointer to leave, so they stay until it is done with them.
      if (at?.hover || !phone()) hide(1800);
    };
    window.addEventListener(SHOW, onShow);
    return () => window.removeEventListener(SHOW, onShow);
  });

  // The pencil beside the name in the header edits the open board.
  useEffect(() => {
    const onEdit = (e: Event) => edit((e as CustomEvent<string | null>).detail ?? null);
    const onShare = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (boards.some((b) => b.id === id)) {
        clearTimeout(away.current);
        setShown(false);
        sharingDirty.current = false;
        setManaging({ id, tab: "sharing", generation: ++sharingGeneration.current });
      }
    };
    window.addEventListener(EDIT, onEdit);
    window.addEventListener(SHARE, onShare);
    return () => { window.removeEventListener(EDIT, onEdit); window.removeEventListener(SHARE, onShare); };
  }, [boards]);

  // The number keys open the first nine boards, unless something else has the keyboard.
  useEffect(() => {
    if (boards.length < 2) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !/^[1-9]$/.test(e.key)) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")) return;
      if (document.querySelector("dialog[open], :popover-open:not([data-tooltip-layer]), main[inert]")) return;
      const board = boards[Number(e.key) - 1];
      const shownId = switching ? switching.id : current;
      if (!board || board.id === shownId) return;
      e.preventDefault();
      warmSurface(board.surface);
      const href = boardHref(board.id);
      const look = looks[board.id ?? "default"];
      const people = board.isShared && board.id ? (sharing[board.id]?.members ?? []).map((m) => ({ id: m.id, name: m.name, avatar: m.avatar, owner: m.role === "owner", admin: m.role === "admin", you: m.id === userId })) : undefined;
      window.dispatchEvent(new CustomEvent(SWITCH_BOARD, { detail: { id: board.id, href, name: board.name, color: board.color, surface: board.surface, tint: board.tint, shared: !!board.isShared, editable: !board.unsorted && (!board.guest || !!board.canManage), colors: look?.colors, count: look?.count, people } }));
      router.push(href, { scroll: false });
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [boards, current, looks, router, sharing, switching, userId]);

  // A press outside the boards only puts them away: the press and the click after it never reach what is behind them.
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!shown) return;
    const outside = (e: PointerEvent) => {
      // A sheet or menu opened from the boards, such as adding one, is theirs too.
      if (e.target instanceof Element && (panel.current?.contains(e.target) || e.target.closest('[data-testid="board-title"], dialog, [popover]'))) return;
      e.stopPropagation();
      clearTimeout(away.current);
      setShown(false);
      const swallow = (c: Event) => { c.preventDefault(); c.stopPropagation(); };
      document.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => document.removeEventListener("click", swallow, { capture: true }), 600);
    };
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, [shown]);
  // On a phone they stay out until one is chosen, a touch lands outside them or Escape is pressed, and the page behind does not move.
  useEffect(() => {
    if (!shown || !phone()) return;
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") { clearTimeout(away.current); setShown(false); } };
    document.documentElement.setAttribute("data-boards-open", "");
    document.addEventListener("keydown", escape);
    return () => {
      document.documentElement.removeAttribute("data-boards-open");
      document.removeEventListener("keydown", escape);
    };
  }, [shown]);

  return (
    <>
      {/* On a phone the page behind the boards is dimmed, and touching it puts them away. */}
      <div aria-hidden data-shown={shown} className="board-flags-veil" />
      <nav
        ref={panel}
        aria-label={t("label")}
        data-testid="board-flags"
        data-shown={shown}
        className="board-flags"
        style={anchor ? ({ "--panel-x": `${anchor.x}px`, "--panel-y": `${anchor.y}px` } as React.CSSProperties) : undefined}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") show(); }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") hide(350); }}
        onClickCapture={(e) => { if (!shown || Date.now() - opened.current < 600 || Date.now() - dropped.current < 400) { e.preventDefault(); e.stopPropagation(); } }}
        onFocus={show}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) hide(150); }}
      >
        <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={own} strategy={rectSortingStrategy}>
            {boards.map((b) => {
              const key = b.id ?? "default";
              // On a touch screen holding a flag shows its name for a moment.
              const touch = {
                onPointerDown: (e: React.PointerEvent) => {
                  if (e.pointerType !== "touch") return;
                  hold.current = setTimeout(() => {
                    setPeek(key);
                    clearTimeout(peekTimer.current);
                    peekTimer.current = setTimeout(() => setPeek(null), 1800);
                  }, 450);
                },
                onPointerUp: () => clearTimeout(hold.current),
                onPointerCancel: () => clearTimeout(hold.current),
                onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
              };
              return (
                <Tile
                  key={key}
                  board={b}
                  look={looks[key]}
                  members={(b.id && sharing[b.id]?.members) || []}
                  open={(switching ? switching.id : current) === b.id}
                  sortable={b.id !== null && !b.guest && !b.unsorted && own.length > 1}
                  peek={peek === key}
                  touch={touch}
                  onOpen={(e) => {
                    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    clearTimeout(away.current);
                    setShown(false);
                    const shownId = switching ? switching.id : current;
                    if (b.id !== shownId) {
                      warmSurface(b.surface);
                      const look = looks[key];
                      const people = b.isShared && b.id ? (sharing[b.id]?.members ?? []).map((m) => ({ id: m.id, name: m.name, avatar: m.avatar, owner: m.role === "owner", admin: m.role === "admin", you: m.id === userId })) : undefined;
                      window.dispatchEvent(new CustomEvent(SWITCH_BOARD, { detail: { id: b.id, href: boardHref(b.id), name: b.name, color: b.color, surface: b.surface, tint: b.tint, shared: !!b.isShared, editable: !b.unsorted && (!b.guest || !!b.canManage), colors: look?.colors, count: look?.count, people } }));
                    }
                  }}
                  onEdit={() => edit(b.id)}
                />
              );
            })}
          </SortableContext>
        </DndContext>
        <button type="button" onClick={() => { clearTimeout(away.current); setShown(false); setAdding(true); }} aria-label={t("newBoard")} data-tooltip={t("newBoard")} data-testid="board-add" className="flag flag-add" disabled={own.length >= 11}>
          <span aria-hidden>+</span>
        </button>
      </nav>
      {managing && (() => {
        const target = boards.find((b) => b.id === managing.id);
        // A board that has gone (left or deleted) is no longer edited, rather than showing the default board in its place.
        if (!target) return null;
        const tab = managing.tab === "sharing" && target.id ? "sharing" : "info";
        const leave = (next: "close" | "sharing" | "info") => {
          setManageExit(undefined);
          sharingDirty.current = false;
          if (tab === "sharing") sharingGeneration.current++;
          router.refresh();
          if (next === "close") setManaging(undefined);
          else {
            setManaging({ id: managing.id, tab: next, generation: ++sharingGeneration.current });
          }
        };
        const requestLeave = (next: "close" | "sharing" | "info") => {
          if (next === tab) return;
          if (tab === "sharing" && sharingDirty.current) setManageExit(next);
          else leave(next);
        };
        const rail = <BoardRail tab={tab} sharing={!!target.id} color={target.color} onTab={requestLeave} />;
        const close = () => requestLeave("close");
        return (
          <>
          <Sheet title={t("manageTitle")} bare wide showCloseButton={false} onClose={close}>
            <div className="flex flex-col items-stretch sm:flex-row sm:items-start">
              {rail}
            {tab === "info" ? (
              <BoardEditor key={managing.id ?? "default"} board={target} look={looks[managing.id ?? "default"]} members={(managing.id && sharing[managing.id]?.members) || []} ownCards={(managing.id && sharing[managing.id]?.ownCards) || 0} choices={(managing.id && sharing[managing.id]?.boards) || []} canCreate={!!(managing.id && sharing[managing.id]?.canCreateBoard)} onClose={close} />
            ) : (
              <div data-surface={target.surface} data-tint={target.tint} className="board-card min-w-0 flex-1" id="board-tabpanel" role="tabpanel" aria-labelledby="board-tab-sharing">
                <PanelTitle name={target.name} color={target.color}><SheetCloseButton onClose={close} /></PanelTitle>
                <BoardSharingPanel boardId={target.id!} active={() => sharingGeneration.current === managing.generation} onDirtyChange={(dirty) => { sharingDirty.current = dirty; }} shared={!!target.isShared} owner={!target.guest} canManage={!target.guest || !!target.canManage} userId={userId} userEmail={userEmail} suggestions={suggestions} shareOrder={!!target.shareOrder} shareStyling={!!target.shareStyling} onDone={close} info={sharing[target.id!] ?? { members: [], invites: [], linkOn: false }} />
              </div>
            )}
            </div>
          </Sheet>
          {manageExit && (
            <ConfirmNote
              title={leaveText("title")}
              body={leaveText("body")}
              confirmLabel={leaveText("discard")}
              stayLabel={leaveText("keep")}
              danger
              onConfirm={() => leave(manageExit)}
              onStay={() => setManageExit(undefined)}
            />
          )}
          </>
        );
      })()}
      {adding && <AddBoardDialog taken={boards.map((b) => b.color)} onClose={() => setAdding(false)} />}
    </>
  );
}
