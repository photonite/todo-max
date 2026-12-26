"use client";

import { useSwitchTarget } from "./board-switch";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { smallIconButton } from "@/components/ui/buttons";
import { type Board } from "@/lib/todos/boards";
import { AddPeopleButton, PersonTag } from "@/components/sharing/person-tag";
import { Rich } from "@/components/ui/rich";
import * as LineArt from "@/components/art/line";
import { PeopleGlyph } from "@/components/ui/glyphs";

/** Tells the flags to come out, from the name of the board in the header, or to go away if they are out. */
export const SHOW = "boards:show";
/** Says whether the flags are out: the detail is `true` or `false`. */
export const SHOWN = "boards:shown";
/** Asks for the editor of a board to open: the detail is its id, `null` for the default board. */
export const EDIT = "boards:edit";
export const SHARE = "boards:share";
/** The name of the open board, in the header. Pressing it brings out the boards, on every screen; the settings button beside it opens the board's panel. */
export function BoardName({ id: pageId, name: pageName, color: pageColor, shared: pageShared = false, editable: pageEditable = true }: { id: string | null; name: string; color: Board["color"]; shared?: boolean; editable?: boolean }) {
  const t = useTranslations("boards");
  // While another board is being fetched, its name, color, id, shared state, and editability are already here.
  const switching = useSwitchTarget();
  const id = switching ? switching.id : pageId;
  const name = switching?.name ?? pageName;
  const color = (switching?.color as Board["color"] | undefined) ?? pageColor;
  const shared = switching?.shared ?? pageShared;
  const editable = switching?.editable ?? pageEditable;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onShown = (e: Event) => setOpen((e as CustomEvent<boolean>).detail);
    window.addEventListener(SHOWN, onShown);
    return () => window.removeEventListener(SHOWN, onShown);
  }, []);
  // On a wide screen the boards come down as a panel under the name, so they are told where it is.
  const show = (e: React.MouseEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    window.dispatchEvent(new CustomEvent(SHOW, { detail: { x: box.left, y: box.bottom } }));
  };
  return (
    <span className="board-title-wrap min-w-0">
      <button type="button" data-color={color} data-testid="board-title" aria-expanded={open} aria-label={t("show", { name: shared ? t("sharedBoardName", { name }) : name })} data-tooltip={t("showTip")} onClick={show} className="board-title">
        {/* The underline is under the name alone, clear of the mark and the chevron after it. */}
        <span aria-hidden className="board-title-tape" />
        <span dir="auto" className="min-w-0 truncate max-sm:whitespace-normal max-sm:break-words max-sm:[display:-webkit-box] max-sm:[-webkit-box-orient:vertical] max-sm:[-webkit-line-clamp:2] max-sm:!my-0 max-sm:!py-0"><Rich text={name} /></span>
        {/* On a phone its people are in the "more" menu, so a mark says the board is shared. The name's label already says it. */}
        {shared && <span aria-hidden data-testid="board-title-shared" className="board-title-shared ms-1 shrink-0 sm:hidden"><PeopleGlyph className="size-5" /></span>}
        {/* Says the name opens something: the boards. */}
        <svg aria-hidden data-testid="board-title-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="board-title-chevron ms-0.5 size-4 shrink-0"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {/* The board's own panel, on a wide screen; on a phone it is reached from the board's flag. */}
      {editable && (
        <button type="button" data-testid="board-title-edit" aria-label={t("edit", { name })} data-tooltip={t("settingsTip")} onClick={() => window.dispatchEvent(new CustomEvent(EDIT, { detail: id }))} className={`board-title-edit ${smallIconButton} shrink-0`}>
          <LineArt.ManageGlyph className="size-6" />
        </button>
      )}
    </span>
  );
}


/** The people of a shared board: name tags hanging from a strip of washi tape above the notes. The owner's is larger and has a crown. */
export function BoardPeople({ boardId, people, className = "", inert = false }: { boardId: string; people: { id: string; name: string; avatar: string | null; owner: boolean; admin?: boolean; you?: boolean }[]; className?: string; inert?: boolean }) {
  const t = useTranslations("boards");
  const sharing = useTranslations("sharing");
  const share = () => window.dispatchEvent(new CustomEvent(SHARE, { detail: boardId }));
  const owner = people.find((person) => person.owner);
  const ordered = [...(owner ? [owner] : []), ...people.filter((person) => !person.owner)];
  return (
    <aside aria-label={sharing("sharedWith", { names: people.map((person) => person.name).join(", ") })} data-testid="board-people" inert={inert} className={`board-people relative flex items-start justify-end gap-2 px-3 pb-1 pt-2 ${className}`}>
      <ul className="relative flex min-w-0 flex-wrap items-start justify-end gap-x-3 gap-y-3 pb-1.5">
        {ordered.map((person, i) => {
          const who = person.you ? t("you") : person.name;
          const label = person.owner ? `${who} (${t("ownerRole")})` : person.admin ? `${who} (${t("adminRole")})` : who;
          return (
            <li key={person.id}>
              <PersonTag name={person.name} avatar={person.avatar} owner={person.owner} admin={person.admin} you={person.you} label={label} index={i} testId={person.owner ? "board-owner" : "board-person"} onClick={share} />
            </li>
          );
        })}
        <li>
          <AddPeopleButton testId="board-add-people" label={t("sharing")} onClick={share} index={ordered.length} />
        </li>
      </ul>
    </aside>
  );
}
