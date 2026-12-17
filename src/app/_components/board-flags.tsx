"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { addBoard, deleteBoard, moveBoard, recolorBoard, renameBoard } from "../actions";
import { boardHref, BOARD_NAME_MAX, type Board } from "@/lib/todos/boards";
import { COLORS } from "@/lib/todos/notes";
import { primary, quiet, secondary } from "./buttons";
import { clearFilters } from "./filters";

const field = "w-full rounded-md border border-current/30 bg-transparent px-2 py-1.5 outline-none focus:border-current/70";

/** A name for a new board, and a button to add it. Adding takes the person to the new board. */
export function AddBoard({ onDone }: { onDone?: () => void }) {
  const t = useTranslations("boards");
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    start(async () => {
      const result = await addBoard(name);
      if (result.error) return setError(result.error);
      setName("");
      onDone?.();
      if (result.id) router.push(boardHref(result.id));
    });
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-1.5 p-1" data-testid="add-board">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-hand text-base note-muted">{t("newBoard")}</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={BOARD_NAME_MAX} placeholder={t("namePlaceholder")} aria-label={t("newBoard")} dir="auto" className={field} />
      </label>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <button type="submit" disabled={pending || !name.trim()} className={`${primary} self-end`}>{t("add")}</button>
    </form>
  );
}

/** Rename, recolor, reorder and delete the board that is open. */
function Manage({ board, boards, first, last }: { board: Board; boards: Board[]; first: boolean; last: boolean }) {
  const t = useTranslations("boards");
  const look = useTranslations("look");
  const [name, setName] = useState(board.name);
  const [error, setError] = useState<string>();
  const [sure, setSure] = useState(false);
  const [pending, start] = useTransition();
  const [seen, setSeen] = useState(board.name);
  if (seen !== board.name) {
    setSeen(board.name);
    setName(board.name);
  }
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
  const index = boards.findIndex((b) => b.id === board.id);
  return (
    <div className="flex flex-col gap-2 p-1" data-testid="manage-board">
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim() !== board.name) act(async () => { const result = await renameBoard(board.id, name); if (!result.error) document.getElementById("manage-board-menu")?.hidePopover(); return result; }); }} className="flex flex-col gap-1.5">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-hand text-base note-muted">{t("rename")}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={BOARD_NAME_MAX} aria-label={t("rename")} dir="auto" className={field} />
        </label>
        <button type="submit" disabled={pending || !name.trim() || name.trim() === board.name} className={`${secondary} self-end`}>{t("save")}</button>
      </form>
      <div role="group" aria-label={t("color")} className="flex flex-wrap">
        {COLORS.map((col) => (
          <button key={col} type="button" disabled={pending} aria-label={look(`colors.${col}`)} aria-pressed={col === board.color} data-tooltip={look(`colors.${col}`)} onClick={() => act(() => recolorBoard(board.id, col))} className="flex size-9 items-center justify-center rounded-full motion-safe:transition hover:scale-110 disabled:opacity-50">
            <span aria-hidden data-color={col} className={`block size-6 rounded-[50%_45%_55%_48%] border border-foreground/30 bg-[var(--note)] ${col === board.color ? "ring-2 ring-foreground" : ""}`} />
          </button>
        ))}
      </div>
      {board.id !== null && (
        <div className="flex gap-1">
          <button type="button" disabled={pending || first || index <= 1} className={quiet} onClick={() => act(() => moveBoard(board.id!, -1))}>{t("earlier")}</button>
          <button type="button" disabled={pending || last} className={quiet} onClick={() => act(() => moveBoard(board.id!, 1))}>{t("later")}</button>
        </div>
      )}
      {board.id !== null && (
        sure ? (
          <div className="flex flex-col gap-1 text-sm">
            <p>{t("deleteHint")}</p>
            <div className="flex justify-end gap-1">
              <button type="button" className={quiet} onClick={() => setSure(false)}>{t("keep")}</button>
              <button type="button" disabled={pending} data-testid="confirm-delete-board" className={`${secondary} text-danger`} onClick={() => act(() => deleteBoard(board.id!))}>{t("confirmDelete")}</button>
            </div>
          </div>
        ) : (
          <button type="button" data-testid="delete-board" className={`${quiet} self-start text-danger`} onClick={() => setSure(true)}>{t("delete")}</button>
        )
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}

/** A small cork board with a few of the board's notes pinned on it: what the panel shows of a board on a wide screen. */
function Mini({ look }: { look?: { colors: string[]; count: number } }) {
  return (
    <span aria-hidden className="mini">
      {(look?.colors ?? []).map((color, i) => (
        <span key={i} data-color={color} className="mini-note" />
      ))}
      {look && look.count > look.colors.length && <span className="mini-more">+{look.count - look.colors.length}</span>}
    </span>
  );
}

/** Tells the flags to come out, from the name of the board in the header. */
const SHOW = "boards:show";

/** The name of the open board, in the header. Hovering or touching it brings out the boards. */
export function BoardName({ name, color }: { name: string; color: Board["color"] }) {
  const t = useTranslations("boards");
  // On a wide screen the boards come down as a panel under the name, so they are told where it is.
  const show = (e: React.SyntheticEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    window.dispatchEvent(new CustomEvent(SHOW, { detail: { x: box.left, y: box.bottom, hover: e.type === "pointerenter" } }));
  };
  return (
    <button type="button" data-color={color} data-testid="board-title" aria-label={t("show", { name })} onPointerEnter={(e) => { if (e.pointerType === "mouse") show(e); }} onClick={show} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) show(e); }} className="board-title">
      <span aria-hidden className="board-title-tape" />
      <span dir="auto" className="min-w-0 truncate">{name}</span>
    </button>
  );
}

/**
 * The person's boards: on a wide screen a panel of colored paper strips under the name in the header, on a phone flags
 * along the bottom. With only the default board there is nothing to switch between, so there are no flags.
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
  const manageId = "manage-board-menu";

  // Filters belong to the board in view: they are not remembered, so they clear when the board changes.
  const seen = useRef(current);
  useEffect(() => {
    if (seen.current === current) return;
    seen.current = current;
    clearFilters();
  }, [current]);
  const addId = "add-board-menu";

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
      router.push(boardHref(board.id));
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [boards, current, router]);

  if (boards.length < 2) return null;
  const open = boards.find((b) => b.id === current) ?? boards[0];
  const ours = boards.indexOf(open);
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
        onClickCapture={(e) => { if (!shown || Date.now() - opened.current < 600) { e.preventDefault(); e.stopPropagation(); } }}
        onFocus={show}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) hide(150); }}
      >
        {boards.map((b) => {
          const on = b.id === current;
          const common = { "data-color": b.color, "data-testid": "board-flag", "data-board": b.id ?? "default" } as const;
          // On a touch screen holding a flag shows its name for a moment.
          const touch = {
            onPointerDown: (e: React.PointerEvent) => {
              if (e.pointerType !== "touch") return;
              hold.current = setTimeout(() => {
                setPeek(b.id ?? "default");
                clearTimeout(peekTimer.current);
                peekTimer.current = setTimeout(() => setPeek(null), 1800);
              }, 450);
            },
            onPointerUp: () => clearTimeout(hold.current),
            onPointerCancel: () => clearTimeout(hold.current),
            onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
          };
          if (on) {
            return (
              <button key={b.id ?? "default"} type="button" popoverTarget={manageId} aria-current="page" aria-label={t("current", { name: b.name })} data-tooltip={t("manage")} data-open="true" className="flag" {...common}>
                <Mini look={looks[b.id ?? "default"]} />
                <span dir="auto" className="flag-name">{b.name}</span>
              </button>
            );
          }
          return (
            <Link key={b.id ?? "default"} href={boardHref(b.id)} onClick={() => { clearTimeout(away.current); setShown(false); }} aria-label={b.name} data-tooltip={b.name} data-peek={peek === (b.id ?? "default") ? "true" : undefined} className="flag" {...common} {...touch}>
              <Mini look={looks[b.id ?? "default"]} />
              <span dir="auto" className="flag-name">{b.name}</span>
            </Link>
          );
        })}
        <button type="button" popoverTarget={addId} aria-label={t("newBoard")} data-tooltip={t("newBoard")} data-testid="board-add" className="flag flag-add" disabled={boards.length >= 12}>
          <span aria-hidden>+</span>
        </button>
      </nav>
      <div id={manageId} popover="auto" data-testid="manage-board-menu" className="note paper menu w-72 p-2 text-sm">
        <Manage board={open} boards={boards} first={ours === 0} last={ours === boards.length - 1} />
      </div>
      <div id={addId} popover="auto" data-testid="add-board-menu" className="note paper menu w-72 p-2 text-sm">
        <AddBoard onDone={() => document.getElementById(addId)?.hidePopover()} />
      </div>
    </>
  );
}
