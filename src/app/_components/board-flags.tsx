"use client";

import Link from "next/link";
import { warmSurface } from "./surface-images";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { closestCenter, DndContext, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { addBoard, arrangeBoards, deleteBoard, recolorBoard, renameBoard, setBoardSurface, setBoardTint } from "../actions";
import { boardHref, BOARD_NAME_MAX, SURFACES, TINTS, type Board } from "@/lib/todos/boards";
import { COLORS } from "@/lib/todos/notes";
import { primary, quiet, secondary } from "./buttons";
import { Sheet, useSheet } from "./sheet";

const field = "w-full rounded-md border border-current/30 bg-transparent px-2 py-1.5 outline-none focus:border-current/70";

/** The pickers for a board's paper color, surface pattern and surface color, on labels, shared by adding and editing. */
function StyleFields({ color, surface, tint, onColor, onSurface, onTint }: {
  color: Board["color"]; surface: Board["surface"]; tint: Board["tint"];
  onColor: (c: Board["color"]) => void; onSurface: (s: Board["surface"]) => void; onTint: (t: Board["tint"]) => void;
}) {
  const t = useTranslations("boards");
  const names = useTranslations("look");
  return (
    <>
      <div className="board-chip flex flex-col gap-1">
        <span className="font-hand text-base">{t("color")}</span>
        <div role="group" aria-label={t("color")} className="flex flex-wrap">
          {COLORS.map((col) => (
            <button key={col} type="button" aria-label={names(`colors.${col}`)} aria-pressed={col === color} data-tooltip={names(`colors.${col}`)} onClick={() => onColor(col)} className="flex size-9 items-center justify-center rounded-full motion-safe:transition hover:scale-110">
              <span aria-hidden data-color={col} className={`block size-6 rounded-[50%_45%_55%_48%] border border-black/30 bg-[var(--note)] ${col === color ? "ring-2 ring-[#262420]" : ""}`} />
            </button>
          ))}
        </div>
      </div>
      <div className="board-chip flex flex-col gap-1">
        <span className="font-hand text-base">{t("surface")}</span>
        <div role="group" aria-label={t("surface")} className="flex flex-wrap gap-2">
          {SURFACES.map((sf) => (
            <button key={sf} type="button" aria-label={t(`surfaces.${sf}`)} aria-pressed={sf === surface} data-tooltip={t(`surfaces.${sf}`)} data-testid={`surface-${sf}`} onClick={() => onSurface(sf)} className="rounded-md motion-safe:transition hover:scale-110">
              {/* A pattern is shown as it is by itself, so the colors below are what changes. */}
              <span aria-hidden data-surface={sf} data-tint="natural" className={`surface-swatch block size-9 rounded-md border border-black/30 ${sf === surface ? "ring-2 ring-[#262420]" : ""}`} />
            </button>
          ))}
        </div>
        <span className="font-hand text-base">{t("tint")}</span>
        <div role="group" aria-label={t("tint")} className="flex flex-wrap gap-2">
          {TINTS.map((ti) => (
            <button key={ti} type="button" aria-label={t(`tints.${ti}`)} aria-pressed={ti === tint} data-tooltip={t(`tints.${ti}`)} data-testid={`tint-${ti}`} onClick={() => onTint(ti)} className="rounded-full motion-safe:transition hover:scale-110">
              <span aria-hidden data-surface={surface} data-tint={ti} className={`surface-swatch block size-7 rounded-full border border-black/30 ${ti === tint ? "ring-2 ring-[#262420]" : ""}`} />
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

/** What a board looks like in its form: a few notes with a checkbox and lines of text, but no title and no buttons. */
function PreviewNotes({ colors = [] }: { colors?: string[] }) {
  const shown = [...colors, "yellow", "pink", "blue"].slice(0, 3);
  return shown.map((c, i) => (
    <span key={i} data-color={c} className="mini-note">
      <i className="mini-box" />
      <i className="mini-line" />
      <i className="mini-line mini-short" />
    </span>
  ));
}

/** A new board, made like an edited one: a name and how it looks, with a preview. Adding takes the person to the new board. */
export function AddBoard({ taken, onDone }: { taken: Board["color"][]; onDone?: () => void }) {
  const t = useTranslations("boards");
  const router = useRouter();
  const [name, setName] = useState("");
  // A color nobody uses yet, so boards are easy to tell apart, until one is picked.
  const [color, setColor] = useState<Board["color"]>(() => COLORS.find((c) => !taken.includes(c)) ?? COLORS[0]);
  const [surface, setSurface] = useState<Board["surface"]>("dots");
  const [tint, setTint] = useState<Board["tint"]>("natural");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    start(async () => {
      const result = await addBoard(name, { color, surface, tint });
      if (result.error) return setError(result.error);
      setName("");
      onDone?.();
      if (result.id) router.push(boardHref(result.id));
    });
  }
  return (
    <form onSubmit={submit} data-surface={surface} data-tint={tint} className="board-card" data-testid="add-board">
      <h2 className="self-start font-hand text-2xl">{t("newBoard")}</h2>
      <div className="flex justify-center">
        <span aria-hidden data-surface={surface} data-tint={tint} className="mini mini-lg" data-testid="board-preview">
          <PreviewNotes />
        </span>
      </div>
      <label className="board-chip flex flex-col gap-1 text-sm">
        <span className="font-hand text-base">{t("rename")}</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={BOARD_NAME_MAX} placeholder={t("namePlaceholder")} aria-label={t("newBoard")} data-autofocus dir="auto" className={field} />
      </label>
      <StyleFields color={color} surface={surface} tint={tint} onColor={setColor} onSurface={setSurface} onTint={setTint} />
      {error && <p role="alert" className="board-chip text-sm text-danger">{error}</p>}
      <div className="board-chip flex justify-end">
        <button type="submit" disabled={pending || !name.trim()} className={primary}>{t("add")}</button>
      </div>
    </form>
  );
}

/** Name, color, surface and deletion of a board, on a note with a preview of the board that changes as it is edited. */
function BoardEditor({ board, look, onClose }: { board: Board; look?: { colors: string[]; count: number }; onClose: () => void }) {
  const t = useTranslations("boards");
  const [name, setName] = useState(board.name);
  const [color, setColor] = useState(board.color);
  const [surface, setSurface] = useState(board.surface);
  const [tint, setTint] = useState(board.tint);
  const [error, setError] = useState<string>();
  const [sure, setSure] = useState(false);
  const [pending, start] = useTransition();
  const act = (f: () => Promise<{ error?: string } | void>) => {
    setError(undefined);
    start(async () => {
      try {
        const result = await f();
        if (result && result.error) setError(result.error);
      } catch (e) {
        // Deleting a board sends the person to the default one.
        if (e && typeof e === "object" && "digest" in e && String(e.digest).startsWith("NEXT_REDIRECT")) throw e;
        setError(t("error"));
      }
    });
  };
  const saveName = () => {
    if (!name.trim() || name.trim() === board.name) return;
    act(async () => {
      const result = await renameBoard(board.id, name);
      if (result.error) setName(board.name);
      return result;
    });
  };
  return (
    <div data-surface={surface} data-tint={tint} className="board-card" data-testid="manage-board">
      <h2 className="self-start font-hand text-2xl">{t("editTitle")}</h2>
      <div className="flex justify-center">
        <span aria-hidden data-surface={surface} data-tint={tint} className="mini mini-lg" data-testid="board-preview">
          <PreviewNotes colors={look?.colors} />
        </span>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); saveName(); }} className="board-chip">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-hand text-base">{t("rename")}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} onBlur={saveName} maxLength={BOARD_NAME_MAX} aria-label={t("rename")} dir="auto" className={field} data-autofocus />
        </label>
      </form>
      <StyleFields color={color} surface={surface} tint={tint}
        onColor={(c) => { setColor(c); act(() => recolorBoard(board.id, c)); }}
        onSurface={(x) => { setSurface(x); act(() => setBoardSurface(board.id, x)); }}
        onTint={(x) => { setTint(x); act(() => setBoardTint(board.id, x)); }} />
      {error && <p role="alert" className="board-chip text-sm text-danger">{error}</p>}
      <div className="board-chip flex items-center justify-between gap-2">
        {board.id !== null ? (
          sure ? (
            <div className="board-chip flex flex-col gap-1 text-sm">
              <p>{t("deleteHint")}</p>
              <div className="flex gap-1">
                <button type="button" className={quiet} onClick={() => setSure(false)}>{t("keep")}</button>
                <button type="button" disabled={pending} data-testid="confirm-delete-board" className={`${secondary} text-danger`} onClick={() => act(() => deleteBoard(board.id!))}>{t("confirmDelete")}</button>
              </div>
            </div>
          ) : (
            <button type="button" data-testid="delete-board" className={`${secondary} text-danger`} onClick={() => setSure(true)}>{t("delete")}</button>
          )
        ) : <span />}
        {!sure && <button type="button" onClick={onClose} className={primary}>{t("done")}</button>}
      </div>
    </div>
  );
}

/** A small cork board with a few of the board's notes pinned on it: what the panel shows of a board on a wide screen. */
function Mini({ look, surface, tint }: { look?: { colors: string[]; count: number }; surface: Board["surface"]; tint: Board["tint"] }) {
  return (
    <span aria-hidden data-surface={surface} data-tint={tint} className="mini">
      {(look?.colors ?? []).map((color, i) => (
        <span key={i} data-color={color} className="mini-note" />
      ))}
      {look && look.count > look.colors.length && <span className="mini-more">+{look.count - look.colors.length}</span>}
    </span>
  );
}

/** Tells the flags to come out, from the name of the board in the header. */
const SHOW = "boards:show";
/** Asks for the editor of a board to open: the detail is its id, `null` for the default board. */
const EDIT = "boards:edit";

/** The pencil beside a board: it edits that board without opening it. */
function Pencil({ name, onClick, className = "" }: { name: string; onClick: () => void; className?: string }) {
  const t = useTranslations("boards");
  return (
    <button type="button" aria-label={t("edit", { name })} data-tooltip={t("edit", { name })} data-testid="board-edit" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onClick(); }} className={`flag-edit ${className}`}>
      <span aria-hidden>✎</span>
    </button>
  );
}

/** The name of the open board, in the header. Hovering or touching it brings out the boards, and the pencil beside it edits it. */
export function BoardName({ id, name, color }: { id: string | null; name: string; color: Board["color"] }) {
  const t = useTranslations("boards");
  // On a wide screen the boards come down as a panel under the name, so they are told where it is.
  const show = (e: React.SyntheticEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    window.dispatchEvent(new CustomEvent(SHOW, { detail: { x: box.left, y: box.bottom, hover: e.type === "pointerenter" } }));
  };
  return (
    <span className="board-title-wrap">
      <button type="button" data-color={color} data-testid="board-title" aria-label={t("show", { name })} onPointerEnter={(e) => { if (e.pointerType === "mouse") show(e); }} onClick={show} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) show(e); }} className="board-title">
        <span aria-hidden className="board-title-tape" />
        <span dir="auto" className="min-w-0 truncate">{name}</span>
      </button>
      <Pencil name={name} onClick={() => window.dispatchEvent(new CustomEvent(EDIT, { detail: id }))} className="title-edit" />
    </span>
  );
}

/** A board's tile in the panel: pressing it opens the board, the pencil edits it, and dragging it puts it in order. */
function Tile({ board, look, open, sortable, peek, touch, onOpen, onEdit }: {
  board: Board; look?: { colors: string[]; count: number }; open: boolean; sortable: boolean; peek: boolean;
  touch: Record<string, unknown>; onOpen: () => void; onEdit: () => void;
}) {
  const key = board.id ?? "default";
  const router = useRouter();
  // The boards are not fetched ahead all at once, only the one that is about to be pressed.
  const warm = () => { if (!open) { router.prefetch(boardHref(board.id)); warmSurface(board.surface); } };
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: key, disabled: !sortable });
  const style = { transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined, transition, zIndex: isDragging ? 5 : undefined };
  return (
    <div ref={setNodeRef} style={style} data-color={board.color} data-dragging={isDragging || undefined} className="flag-item">
      <Link
        href={boardHref(board.id)}
        prefetch={false}
        onPointerEnter={warm}
        onFocus={warm}
        onClick={onOpen}
        aria-current={open ? "page" : undefined}
        aria-label={open ? undefined : board.name}
        data-tooltip={board.name}
        data-open={open ? "true" : undefined}
        data-peek={peek ? "true" : undefined}
        data-color={board.color}
        data-testid="board-flag"
        data-board={key}
        className="flag"
        {...touch}
        {...(sortable ? { "aria-describedby": attributes["aria-describedby"], "aria-roledescription": attributes["aria-roledescription"], ...listeners } : {})}
      >
        <Mini look={look} surface={board.surface} tint={board.tint} />
        <span dir="auto" className="flag-name">{board.name}</span>
      </Link>
      <Pencil name={board.name} onClick={onEdit} />
    </div>
  );
}

/**
 * The person's boards: on a wide screen a panel of colored paper strips under the name in the header, on a phone flags
 * along the bottom. With only the default board they are that board and a tile for adding another.
 */
export function BoardFlags({ boards, looks = {} }: { boards: Board[]; looks?: Record<string, { colors: string[]; count: number }> }) {
  const t = useTranslations("boards");
  const router = useRouter();
  // The open board is in the address. Under an open todo the address says nothing about it, so the last one stays.
  const path = usePathname();
  const target = /^\/b\/([0-9a-f-]{36})/i.exec(path)?.[1] ?? (path === "/" ? null : undefined);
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
  const [editing, setEditing] = useState<string | null | undefined>();
  const edit = (id: string | null) => { clearTimeout(away.current); setShown(false); setEditing(id); };
  const dndId = useId();
  const dropped = useRef(0);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 350, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates, keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] } }),
  );
  // The default board stays first: only the others are put in order.
  const own = boards.filter((b) => b.id !== null).map((b) => b.id!);
  function onDragEnd(e: DragEndEvent) {
    // What is let go of is not also pressed.
    dropped.current = Date.now();
    const from = own.indexOf(String(e.active.id));
    const to = e.over ? own.indexOf(String(e.over.id)) : -1;
    if (from < 0 || to < 0 || from === to) return;
    arrangeBoards(arrayMove(own, from, to)).then(() => router.refresh());
  }

  // A new board is named on a note in the middle of the screen, like a new todo.
  const [adding, setAdding] = useSheet();

  // On a phone the strip scrolls sideways, so the open board is brought to the middle when it comes out.
  const strip = useRef<HTMLElement>(null);
  useEffect(() => {
    if (shown) strip.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: "center", block: "center", behavior: "instant" });
  }, [shown]);

  // The name in the header asks for the flags. The pointer has some way to go to reach them, so they wait a little longer.
  useEffect(() => {
    const onShow = (e: Event) => {
      const at = (e as CustomEvent<{ x: number; y: number; hover: boolean }>).detail;
      // Whatever brought the boards out, the tap that did it must not also land on one of them, or on a note beneath.
      if (!at?.hover) opened.current = Date.now();
      if (at) setAnchor({ x: Math.max(8, Math.min(at.x, window.innerWidth - 17 * 16 - 8)), y: at.y });
      show();
      hide(1800);
    };
    window.addEventListener(SHOW, onShow);
    return () => window.removeEventListener(SHOW, onShow);
  });

  // The pencil beside the name in the header edits the open board.
  useEffect(() => {
    const onEdit = (e: Event) => edit((e as CustomEvent<string | null>).detail ?? null);
    window.addEventListener(EDIT, onEdit);
    return () => window.removeEventListener(EDIT, onEdit);
  });

  // The number keys open the first nine boards, unless something else has the keyboard.
  useEffect(() => {
    if (boards.length < 2) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !/^[1-9]$/.test(e.key)) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")) return;
      if (document.querySelector("dialog[open], :popover-open:not([data-tooltip-layer]), main[inert]")) return;
      const board = boards[Number(e.key) - 1];
      if (!board || board.id === current) return;
      e.preventDefault();
      warmSurface(board.surface);
      router.push(boardHref(board.id));
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [boards, current, router]);

  const open = boards.find((b) => b.id === current) ?? boards[0];
  return (
    <>
      {/* The only thing always in view: the name of the open board, on a tab of its color. Coming near it brings out all the flags. */}
      <span
        aria-hidden
        data-color={open.color}
        data-shown={shown}
        data-testid="board-hint"
        className="flag-hint"
        onPointerEnter={(e) => { if (e.pointerType === "mouse") show(); }}
        onPointerLeave={(e) => hide(e.pointerType === "mouse" ? 350 : 3500)}
        onPointerDown={(e) => { if (e.pointerType !== "mouse") { opened.current = Date.now(); show(); hide(3500); } }}
      >
        <span dir="auto" className="flag-name">{open.name}</span>
      </span>
      <nav
        ref={strip}
        aria-label={t("label")}
        data-testid="board-flags"
        data-shown={shown}
        className="board-flags"
        style={anchor ? ({ "--panel-x": `${anchor.x}px`, "--panel-y": `${anchor.y}px` } as React.CSSProperties) : undefined}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") show(); }}
        onPointerLeave={(e) => hide(e.pointerType === "mouse" ? 350 : 3500)}
        // A finger on the hidden strip opens it, and nothing is pressed by that touch.
        onPointerDownCapture={(e) => { if (e.pointerType !== "mouse" && !shown) { e.preventDefault(); e.stopPropagation(); opened.current = Date.now(); show(); hide(3500); } }}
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
                <Tile key={key} board={b} look={looks[key]} open={b.id === current} sortable={b.id !== null && own.length > 1} peek={peek === key} touch={touch} onOpen={() => { clearTimeout(away.current); setShown(false); }} onEdit={() => edit(b.id)} />
              );
            })}
          </SortableContext>
        </DndContext>
        <button type="button" onClick={() => { clearTimeout(away.current); setShown(false); setAdding(true); }} aria-label={t("newBoard")} data-tooltip={t("newBoard")} data-testid="board-add" className="flag flag-add" disabled={boards.length >= 12}>
          <span aria-hidden>+</span>
        </button>
      </nav>
      {editing !== undefined && (
        <Sheet title={t("editTitle")} bare onClose={() => setEditing(undefined)}>
          <BoardEditor key={editing ?? "default"} board={boards.find((b) => b.id === editing) ?? boards[0]} look={looks[editing ?? "default"]} onClose={() => setEditing(undefined)} />
        </Sheet>
      )}
      {adding && (
        <Sheet title={t("newBoard")} bare onClose={() => setAdding(false)}>
          <AddBoard taken={boards.map((b) => b.color)} onDone={() => setAdding(false)} />
        </Sheet>
      )}
    </>
  );
}
