"use client";

import { UNSORTED } from "@/lib/todos/boards";
import { useState } from "react";
import { SORTS, type Sort } from "@/lib/todos/order";
import { useTranslations } from "next-intl";
import { iconButton } from "./buttons";
import * as HeaderArt from "./art/header";
import * as PaperArt from "./art/paper";
import { useTrackedAction } from "./use-tracked-action";


/** One small drawing for each way to sort: a clock, a clock looking back, a calendar, the letters, and a grip. The same outline on the header's button and in the menus. */
function SortIcon({ sort, className = "size-6" }: { sort: Sort; className?: string }) {
  const Drawing = { newest: PaperArt.SortNewest, oldest: PaperArt.SortOldest, due: PaperArt.SortDue, title: PaperArt.SortTitle, custom: PaperArt.SortCustom }[sort];
  return <Drawing className={className} />;
}

/** The sort being shown, and choosing another. It follows the server, which also changes it when a note is dragged. */
function useSort(sort: Sort, board: string | null, guest: boolean, menu?: string) {
  const [chosen, setChosen] = useState(sort);
  const [from, setFrom] = useState(sort);
  const action = useTrackedAction(`board:${board ?? "default"}:sort`);
  if (from !== sort) {
    setFrom(sort);
    setChosen(sort);
  }
  const choose = (next: Sort) => {
    setChosen(next);
    action.run({
      key: "choice",
      label: next,
      path: "/api/form-saves/boards/sort",
      fields: { sort: next, board: board ?? "", guest: guest ? "true" : "false" },
      order: `board:${board ?? "default"}:sort`,
      snapshot: { kind: "board-sort", board: board ?? "", sort: next },
      repeatable: true,
      rejected: "The sort was not saved.",
    });
    if (menu) document.getElementById(menu)?.hidePopover();
  };
  return [chosen, choose] as const;
}

/** The ways to sort as a row of buttons. */
function SortChoices({ chosen, choose, ordered = true }: { chosen: Sort; choose: (next: Sort) => void; ordered?: boolean }) {
  const t = useTranslations("sort");
  return (
    <div role="group" aria-label={t("label")} className="flex">
      {SORTS.filter((s) => ordered || s !== "custom").map((s) => (
        <button key={s} type="button" aria-label={t(s)} aria-pressed={chosen === s} data-tooltip={t(s)} onClick={() => choose(s)} className="relative flex min-h-11 min-w-11 items-center justify-center rounded-full motion-safe:transition hover:bg-foreground/[0.07] aria-pressed:bg-foreground/[0.12] aria-pressed:ring-2 aria-pressed:ring-foreground/40">
          <SortIcon sort={s} />
        </button>
      ))}
    </div>
  );
}

/** How the board is ordered. My order is the one arranged by dragging, and it is kept while another sort is shown. */
export function SortMenu({ sort, dropPins, board, guest = false }: { sort: Sort; dropPins: boolean; board: string | null; guest?: boolean }) {
  const t = useTranslations("sort");
  const [drop, chooseDrop] = useDropPins(dropPins, "sort-menu");
  const [chosen, choose] = useSort(sort, board, guest, "sort-menu");
  // The other menus hang from the right edge of the page. This one hangs from its own button, which is further left. On a phone it is a sheet at the bottom.
  const place = (button: HTMLElement) => {
    const menu = document.getElementById("sort-menu");
    if (!menu) return;
    menu.style.insetInlineEnd = window.innerWidth >= 640 ? `${Math.max(8, document.documentElement.dir === "rtl" ? button.getBoundingClientRect().left : window.innerWidth - button.getBoundingClientRect().right)}px` : "";
  };
  return (
    <>
      <button type="button" popoverTarget="sort-menu" onClick={(e) => place(e.currentTarget)} aria-label={t("current", { sort: t(chosen) })} data-tooltip={t("label")} data-testid="sort" className={`${iconButton} ${chosen !== "newest" ? "before:bg-foreground/10" : ""}`}>
        <SortIcon sort={chosen} />
      </button>
      <div id="sort-menu" popover="auto" data-testid="sort-menu" className="note paper menu p-2">
        <SortChoices chosen={chosen} choose={choose} ordered={board !== UNSORTED} />
        <div className="sm:hidden">
          <div className="my-1 border-t border-dashed border-current/20" />
          <PinChoices drop={drop} choose={chooseDrop} />
        </div>
      </div>
    </>
  );
}

/** On a phone the sort and the pin choices are in the panel that holds the search and the filters, so the header has one button fewer. */
export function ViewOptions({ sort, dropPins, board, guest = false }: { sort: Sort; dropPins: boolean; board: string | null; guest?: boolean }) {
  const [drop, chooseDrop] = useDropPins(dropPins, "");
  const [chosen, choose] = useSort(sort, board, guest);
  return (
    <>
      <SortChoices chosen={chosen} choose={choose} ordered={board !== UNSORTED} />
      <PinChoices drop={drop} choose={chooseDrop} />
    </>
  );
}

function PinIcon({ slashed, line = false }: { slashed: boolean; line?: boolean }) {
  const art = line ? HeaderArt : PaperArt;
  const Drawing = slashed ? art.PinSlashed : art.Pin;
  return <Drawing className="size-6" />;
}

/** What dropping a note across the pinned line does, as a button of its own beside Sort. */
function useDropPins(dropPins: boolean, menu?: string) {
  const [drop, setDrop] = useState(dropPins);
  const [seen, setSeen] = useState(dropPins);
  const action = useTrackedAction("account:drop-pins");
  if (seen !== dropPins) {
    setSeen(dropPins);
    setDrop(dropPins);
  }
  const choose = (next: boolean) => {
    setDrop(next);
    action.run({
      key: "choice",
      label: next ? "Pins" : "Blocked",
      path: "/api/form-saves/boards/drop-pins",
      fields: { mode: next ? "pin" : "block" },
      order: "account:drop-pins",
      snapshot: { kind: "drop-pins", mode: next ? "pin" : "block" },
      repeatable: true,
      rejected: "The pin choice was not saved.",
    });
    if (menu) document.getElementById(menu)?.hidePopover();
  };
  return [drop, choose] as const;
}

/** The two choices for dropping across the pinned line. */
function PinChoices({ drop, choose }: { drop: boolean; choose: (next: boolean) => void }) {
  const t = useTranslations("pinMode");
  return (
    <div role="group" aria-label={t("label")} className="flex">
      {([[false, t("blockedChoice")], [true, t("pinsChoice")]] as const).map(([on, text]) => (
        <button key={text} type="button" aria-label={text} aria-pressed={drop === on} data-tooltip={text} onClick={() => choose(on)} className="relative flex min-h-11 min-w-11 items-center justify-center rounded-full motion-safe:transition hover:bg-foreground/[0.07] aria-pressed:bg-foreground/[0.12] aria-pressed:ring-2 aria-pressed:ring-foreground/40">
          <PinIcon slashed={!on} />
        </button>
      ))}
    </div>
  );
}

export function PinMode({ dropPins }: { dropPins: boolean }) {
  const t = useTranslations("pinMode");
  const [drop, choose] = useDropPins(dropPins, "pin-menu");
  const place = (button: HTMLElement) => {
    const menu = document.getElementById("pin-menu");
    if (!menu) return;
    menu.style.insetInlineEnd = window.innerWidth >= 640 ? `${Math.max(8, document.documentElement.dir === "rtl" ? button.getBoundingClientRect().left : window.innerWidth - button.getBoundingClientRect().right)}px` : "";
  };
  return (
    <>
      <button type="button" popoverTarget="pin-menu" onClick={(e) => place(e.currentTarget)} aria-label={t("trigger", { mode: drop ? t("pins") : t("blocked") })} data-tooltip={t("tooltip")} data-testid="pin-mode" className={`${iconButton} max-sm:!hidden ${drop ? "before:bg-foreground/10" : ""}`}>
        <PinIcon slashed={!drop} line />
      </button>
      <div id="pin-menu" popover="auto" data-testid="pin-menu" className="note paper menu p-2">
        <PinChoices drop={drop} choose={choose} />
      </div>
    </>
  );
}
