"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { directionOf } from "@/i18n/locales";
import { type Sort } from "@/lib/todos/order";
import { iconButton } from "@/components/ui/buttons";
import { MoreGlyph } from "@/components/ui/glyphs";
import { Avatar } from "@/components/ui/avatar";
import * as LineArt from "@/components/art/line";
import { EDIT, SHARE } from "./board-name";
import { SelectHand, useBoardSelection } from "./board-selection";
import { SortIcon } from "./sort-menu";

const MENU = "more-menu";
const row = "flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-start hover:bg-foreground/[0.07]";

/** Hides this menu, then opens another as a sheet of its own: opened from a row inside this one, it would be nested and keep this one open under it. */
function swapTo(id: string) {
  document.getElementById(MENU)?.hidePopover();
  document.getElementById(id)?.showPopover();
}

/**
 * On a phone, the header tools that make room for the board's name: its people, its settings, select, sort and notifications, each a row
 * that opens the panel the header uses on a wide screen. Hidden from 640px up, where every tool has its own button.
 */
export function MoreMenu({ unread, sort, boardId, editable, people }: { unread: number; sort: Sort; boardId: string | null; editable: boolean; people?: { id: string; name: string; avatar: string | null; owner: boolean }[] }) {
  const t = useTranslations("boards");
  const s = useTranslations("sort");
  const n = useTranslations("notifications");
  const sel = useTranslations("selection");
  const locale = useLocale();
  const { selecting, start, stop } = useBoardSelection();
  const [open, setOpen] = useState(false);
  const hide = () => document.getElementById(MENU)?.hidePopover();
  const faces = people ? [...people.filter((p) => p.owner), ...people.filter((p) => !p.owner)].slice(0, 3) : [];
  return (
    <span data-more className="contents">
      <button type="button" popoverTarget={MENU} aria-expanded={open} aria-label={unread ? t("moreUnread", { count: unread }) : t("more")} data-tooltip={t("more")} data-testid="more" className={`${iconButton} relative`}>
        <MoreGlyph className="size-6" />
        {unread > 0 && <span aria-hidden data-testid="more-unread" className="absolute top-2 end-2 size-2.5 rounded-full bg-red-600 ring-2 ring-background" />}
      </button>
      <div id={MENU} popover="auto" dir={directionOf(locale)} data-testid="more-menu" onToggle={(e) => setOpen(e.newState === "open")} className="note paper menu p-2 text-sm">
        {people && boardId && (
          <button type="button" data-testid="more-people" aria-label={t("peopleCount", { count: people.length })} onClick={() => { hide(); window.dispatchEvent(new CustomEvent(SHARE, { detail: boardId })); }} className={row}>
            <span aria-hidden className="flex -space-x-2 rtl:space-x-reverse">
              {faces.map((p) => <span key={p.id} className="rounded-full ring-2 ring-[var(--paper,white)]"><Avatar name={p.name} url={p.avatar} size={24} /></span>)}
            </span>
            {t("people")}
            <span aria-hidden className="ms-auto font-medium note-muted">{people.length}</span>
          </button>
        )}
        {editable && (
          <button type="button" data-testid="more-settings" onClick={() => { hide(); window.dispatchEvent(new CustomEvent(EDIT, { detail: boardId })); }} className={row}>
            <LineArt.ManageGlyph className="size-6" />
            {t("settingsTip")}
          </button>
        )}
        <button type="button" data-testid="more-select" onClick={() => { hide(); if (selecting) stop(); else start(); }} className={row}>
          <SelectHand />
          {sel(selecting ? "stop" : "start")}
        </button>
        <button type="button" data-testid="more-sort" onClick={() => swapTo("sort-menu")} className={row}>
          <SortIcon sort={sort} />
          {s("label")}
          <span className="ms-auto note-muted">{s(sort)}</span>
        </button>
        <button type="button" data-testid="more-notifications" onClick={() => swapTo("notifications-menu")} className={row}>
          <LineArt.Bell className="size-6" />
          {n("bell")}
          {unread > 0 && <span className="ms-auto min-w-5 rounded-full bg-red-600 px-1.5 text-center text-xs font-medium text-white">{unread}</span>}
        </button>
      </div>
    </span>
  );
}
