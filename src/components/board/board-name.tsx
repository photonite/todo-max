"use client";

import { useSwitchTarget } from "./board-switch";
import { useTranslations } from "next-intl";
import { type Board } from "@/lib/todos/boards";
import { AddPeopleButton, PersonTag } from "@/components/sharing/person-tag";
import { Rich } from "@/components/ui/rich";
import * as LineArt from "@/components/art/line";

/** Tells the flags to come out, from the name of the board in the header. */
export const SHOW = "boards:show";
/** Asks for the editor of a board to open: the detail is its id, `null` for the default board. */
export const EDIT = "boards:edit";
export const SHARE = "boards:share";
/** The name of the open board, in the header. Hovering or touching it brings out the boards, and the pencil beside it edits it. */
export function BoardName({ id: pageId, name: pageName, color: pageColor, shared: pageShared = false, editable: pageEditable = true }: { id: string | null; name: string; color: Board["color"]; shared?: boolean; editable?: boolean }) {
  const t = useTranslations("boards");
  // While another board is being fetched, its name, color, id, shared state, and editability are already here.
  const switching = useSwitchTarget();
  const id = switching ? switching.id : pageId;
  const name = switching?.name ?? pageName;
  const color = (switching?.color as Board["color"] | undefined) ?? pageColor;
  const shared = switching?.shared ?? pageShared;
  const editable = switching?.editable ?? pageEditable;
  // On a wide screen the boards come down as a panel under the name, so they are told where it is.
  const show = (e: React.SyntheticEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    window.dispatchEvent(new CustomEvent(SHOW, { detail: { x: box.left, y: box.bottom, hover: e.type === "pointerenter" } }));
  };
  return (
    <span className="board-title-wrap min-w-0">
      <button type="button" data-color={color} data-testid="board-title" aria-label={t("show", { name: shared ? t("sharedBoardName", { name }) : name })} onPointerEnter={(e) => { if (e.pointerType === "mouse") show(e); }} onClick={(e) => { if ((e.nativeEvent as PointerEvent).pointerType === "mouse" || (e.target as Element).closest("[data-edit]")) window.dispatchEvent(new CustomEvent(EDIT, { detail: id })); else show(e); }} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) show(e); }} className="board-title">
        {/* The underline is under the name alone: the icon after it is clear of it. */}
        <span aria-hidden className="board-title-tape" style={editable ? { insetInlineEnd: "1.875rem" } : undefined} />
        <span dir="auto" className="min-w-0 truncate max-sm:whitespace-normal max-sm:break-words max-sm:[display:-webkit-box] max-sm:[-webkit-box-orient:vertical] max-sm:[-webkit-line-clamp:2] max-sm:!my-0 max-sm:!py-0"><Rich text={name} /></span>
        {/* On a phone its people are in the "more" menu, so a mark says the board is shared. The name's label already says it. */}
        {shared && <LineArt.PeopleGlyph aria-hidden data-testid="board-title-shared" className="board-title-shared ms-1 size-5 shrink-0 opacity-70 sm:hidden" />}
        {editable && <span data-edit data-testid="board-title-edit" aria-hidden className="board-title-edit ms-1.5 grid size-6 shrink-0 place-items-center"><LineArt.ManageGlyph className="size-6" /></span>}
      </button>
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
