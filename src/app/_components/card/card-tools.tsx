"use client";

import { useTranslations } from "next-intl";
import type { Board } from "../../../lib/todos/boards";
import type { Color, Paper } from "../../../lib/todos/notes";
import type { Departure } from "../../../lib/form-operations/todo-departure-client";
import { LookNote } from "./frame";
import { BrushGlyph, CheckGlyph, MinusGlyph, PlusGlyph } from "@/app/_components/ui/glyphs";
import { LookPanel } from "./look-panel";
import { BoardChoice } from "@/app/_components/board/board-choice";
import { iconButton } from "@/app/_components/ui/buttons";
import { Icon } from "@/app/_components/ui/icon";
import { Picker } from "@/app/_components/ui/picker";
import type { useNoteLook } from "./use-note-look";
import { menuHeading } from "@/app/_components/ui/class-names";

type Mode = "view" | "delete" | "leave" | "kind";

/** The open card's boards: one button, and a menu that puts the card on or takes it off each of the viewer's boards. */
export function BoardMenu({ todoId, personalBoards, sharedBoards, shownPlaceIds, shownSharedIds, owner, placeOn, changeBoardCard }: {
  todoId: string; personalBoards: Board[]; sharedBoards: Board[]; shownPlaceIds: string[]; shownSharedIds: string[]; owner: boolean;
  placeOn: (place: string, on: boolean) => void; changeBoardCard: (board: Board, action: "add" | "remove") => void;
}) {
  const boardT = useTranslations("boards");
  return (
    <>
      <button type="button" popoverTarget={`board-${todoId}`} className={`${iconButton} ms-auto`} aria-label={boardT("move")} data-tooltip={boardT("move")} data-testid="board-button">
        <Icon e="📌" />
      </button>
      <Picker id={`board-${todoId}`} data-testid="board-menu" className="style-menu note paper min-w-[15rem] p-2">
        <p className={menuHeading}>{sharedBoards.length ? boardT("personalBoards") : boardT("moveTo")}</p>
        {personalBoards.map((b) => {
          const here = shownPlaceIds.includes(b.id ?? "focus");
          // The menu stays open, so a card can be put on several boards in one go.
          return (
            <BoardChoice key={b.id ?? "default"} color={b.color} name={b.name} aria-pressed={here} data-testid="board-choice" className={here ? "bg-foreground/10 ring-1 ring-current/30" : ""} onClick={() => placeOn(b.id ?? "focus", !here)}
              end={<span role="img" aria-label={boardT(here ? "takeOff" : "add")} data-tooltip={boardT(here ? "takeOff" : "add")} className="grid size-6 shrink-0 place-items-center">{here ? <MinusGlyph className="size-4" /> : <PlusGlyph className="size-4" />}</span>} />
                        );
        })}
        {sharedBoards.length > 0 && <p className="px-2 pt-2 pb-1 font-hand text-base note-muted">{boardT("sharedBoards")}</p>}
        {sharedBoards.map((b) => {
          const onBoard = b.id !== null && shownSharedIds.includes(b.id);
          const canRemove = owner || !b.guest || b.canManage;
          return (
            <BoardChoice key={b.id} color={b.color} name={b.name} disabled={onBoard && !canRemove} aria-pressed={onBoard} data-testid="shared-board-choice" onClick={() => changeBoardCard(b, onBoard ? "remove" : "add")}
              end={<span role="img" aria-label={onBoard ? (canRemove ? boardT("removeCard") : boardT("onBoard")) : boardT("add")} data-tooltip={onBoard ? (canRemove ? boardT("removeCard") : boardT("onBoard")) : boardT("add")} className="grid size-6 shrink-0 place-items-center">{onBoard ? (canRemove ? <MinusGlyph className="size-4" /> : <CheckGlyph className="size-4" />) : <PlusGlyph className="size-4" />}</span>} />
                        );
        })}
      </Picker>
    </>
  );
}

/** The open note's look: a button showing it, and the menu that changes it. Only the owner of a card on its own changes its colour and paper. */
export function StyleMenu({ todoId, shown, styleSaving, first, recolor, chooseLook }: {
  todoId: string; shown: ReturnType<typeof useNoteLook>["shown"]; styleSaving: boolean; first: boolean; recolor: boolean;
  chooseLook: ReturnType<typeof useNoteLook>["chooseLook"];
}) {
  const look = useTranslations("look");
  return (
    <>
      <button type="button" popoverTarget={`style-${todoId}`} className={`relative flex h-11 items-center gap-0.5 rounded-xl px-2 hover:bg-foreground/[0.07] ${first ? "ms-auto" : ""}`} aria-label={look("style")} data-tooltip={look("style")}>
        <LookNote color={shown.color} paper={shown.paper} size={shown.size} frame={shown.frame} />
        <BrushGlyph className="relative -ms-3 size-7 shrink-0 translate-y-2" />
        {styleSaving && <span aria-hidden data-testid="style-saving" className="absolute end-1 top-1 size-2 rounded-full bg-foreground/60 motion-safe:animate-pulse" />}
      </button>
      <Picker id={`style-${todoId}`} data-testid="style" className="style-menu min-w-[19rem] rounded-xl bg-white p-2 text-[#262420] shadow-xl ring-1 ring-black/10 [color-scheme:light]">
        <div className="flex flex-col gap-1.5">
          <LookPanel
            color={shown.color}
            paper={shown.paper}
            size={shown.size}
            frame={shown.frame}
            {...(recolor && { onColor: (col: Color) => chooseLook("color", col), onPaper: (p: Paper) => chooseLook("paper", p) })}
            onSize={(z) => chooseLook("size", z)}
            onFrame={(f) => chooseLook("frame", f)}
          />
        </div>
      </Picker>
    </>
  );
}

/** Deleting or leaving the card, and the question each of those and turning a todo into a note asks first. */
export function CardDeparture({ mode, below, departing, deletable, member, setMode, close, changeKind, departTodo }: {
  mode: Mode; below: number; departing: boolean; deletable: boolean; member: boolean;
  setMode: (mode: Mode) => void; close: () => void; changeKind: (kind: "note") => void; departTodo: (kind: Departure) => void;
}) {
  const t = useTranslations("todo");
  const c = useTranslations("common");
  return mode === "delete" || mode === "leave" || mode === "kind" ? (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <span className="text-sm">{mode === "kind" ? t("kindWarn") : mode === "leave" ? t("leaveAsk") : below ? t("deleteSubs", { count: below }) : t("deletePerm")}</span>
      <button type="button" className={iconButton} disabled={mode !== "kind" && departing} aria-label={c("confirm")} data-tooltip={mode === "kind" ? t("yesNote") : mode === "delete" ? t("yesDelete") : t("yesLeave")} onClick={() => (mode === "kind" ? changeKind("note") : departTodo(mode))}>
        <Icon e="✅" />
      </button>
      <button type="button" className={iconButton} aria-label={c("cancel")} data-tooltip={c("cancel")} onClick={close}>
        <Icon e="✖️" />
      </button>
    </div>
  ) : deletable || member ? (
    <button type="button" className={iconButton} disabled={departing} aria-label={deletable ? t("deleteTodo") : t("leaveTodo")} data-tooltip={deletable ? t("deleteTodo") : t("leaveTodo")} onClick={() => setMode(deletable ? "delete" : "leave")}>
      <Icon e={deletable ? "🗑️" : "👋"} />
    </button>
  ) : null;
}
