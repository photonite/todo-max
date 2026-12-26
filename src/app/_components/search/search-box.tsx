"use client";

import { forgetAllBoards, useEverywhere, useSwitchEverywhere, warmAllBoards } from "./search-handoff";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { isBoardId } from "../../../lib/todos/boards";
import { useTranslations } from "next-intl";
import { iconButton } from "@/app/_components/ui/buttons";
import { useFiltering } from "@/app/_components/board/filters";
import { useBoardSearch } from "./board-search";
import { AllBoardsGlyph, BackGlyph, CloseGlyph, OneBoardGlyph, SearchGlyph } from "@/app/_components/ui/glyphs";
import * as HeaderArt from "@/app/_components/art/header";

/**
 * The board's search, in its header: a button, or Ctrl or Cmd and K, turns the header into a field that narrows the board as
 * it is typed in, with the filters on its right. The filters stay mounted while it is closed, as they hide the notes.
 * `name` is the open board's name, for the field to say where it searches.
 */
export function SearchBox({ name, filters }: { name: string; filters?: React.ReactNode }) {
  const t = useTranslations("search");
  const filtering = useFiltering();
  const { board, text, setText } = useBoardSearch();
  const field = useRef<HTMLInputElement>(null);
  const everywhere = useEverywhere();
  // The board the address says every board's search came from: only a real board, so the way back cannot lead elsewhere.
  const asked = useSearchParams().get("from");
  const from = asked === "default" || isBoardId(asked) ? asked : null;
  const switchEverywhere = useSwitchEverywhere();
  const [opened, setOpened] = useState(false);
  // Words typed keep it open, also after a reload or coming back from a note, and so does searching every board.
  const open = opened || text !== "" || everywhere;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k") return;
      // Under an open note the header is out of reach.
      if (!field.current || field.current.closest("[inert]")) return;
      e.preventDefault();
      setOpened(true);
      field.current?.focus();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (opened) field.current?.focus();
  }, [opened]);

  // Once the typing pauses, every board's cards are read ahead, so turning to them shows them at once.
  const typed = text.trim() !== "";
  useEffect(() => {
    if (!typed) return;
    const timer = setTimeout(warmAllBoards, 600);
    return () => clearTimeout(timer);
  }, [typed]);
  // Each new search, and each visit to the board, reads them afresh.
  useEffect(() => {
    if (!open) forgetAllBoards();
  }, [open]);
  useEffect(() => forgetAllBoards(), []);
  // While every board is searched, the address holds the words, so a reload or a shared link searches them again. Not while
  // closing, which clears them: that would write over the way back to the board.
  const leaving = useRef(false);
  useEffect(() => {
    if (!everywhere) leaving.current = false;
    if (!everywhere || leaving.current) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("q") === text.trim()) return;
    url.searchParams.set("q", text.trim());
    window.history.replaceState(null, "", url);
  }, [everywhere, text]);

  const close = () => {
    if (everywhere) {
      leaving.current = true;
      switchEverywhere(false, "", board ?? "default");
    }
    setText("");
    setOpened(false);
  };

  return (
    <div
      data-search-open={open || undefined}
      onBlur={(e) => { if (!text && !e.currentTarget.contains(e.relatedTarget)) setOpened(false); }}
      className={open ? "flex min-w-0 flex-1 items-center gap-1" : "contents"}
    >
      {!open && (
        <button type="button" onClick={() => setOpened(true)} aria-label={t("open")} data-tooltip={t("openTip")} data-testid="search-open" data-filtering={filtering || undefined} className={`${iconButton} ${filtering ? "before:!bg-foreground/15 before:!opacity-100" : ""}`}>
          <HeaderArt.Find className="size-6" />
          {filtering && <span aria-hidden className="absolute end-1.5 top-1.5 size-2.5 rounded-full bg-[var(--note-pink)] ring-1 ring-black/30" />}
        </button>
      )}
      {/* Searching every board from a board, back clears the search and closes it on that board; otherwise, on a phone, it closes the search. */}
      {everywhere && from !== null ? (
        <button type="button" onClick={close} aria-label={t("back")} data-tooltip={t("back")} data-testid="search-back" className={iconButton}>
          <BackGlyph className="size-6 rtl:-scale-x-100" />
        </button>
      ) : open && (
        <button type="button" onClick={close} aria-label={t("close")} data-tooltip={t("close")} data-testid="search-close" className={`${iconButton} sm:!hidden`}>
          <BackGlyph className="size-6 rtl:-scale-x-100" />
        </button>
      )}
      {/* Hidden while closed rather than gone, so it can be focused at once. */}
      <label className={open ? "board-chip flex min-h-12 min-w-0 flex-1 items-center gap-1 !p-0.5 !rotate-0" : "hidden"}>
        <SearchGlyph className="ms-2 size-5 shrink-0 opacity-60" />
        <input
          ref={field}
          type="search"
          aria-label={t("field")}
          placeholder={everywhere ? t("placeholder") : t("placeholderBoard", { board: name })}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") { e.preventDefault(); close(); }
            else if (e.key === "Enter") e.preventDefault();
          }}
          dir="auto"
          data-testid="search-field"
          className="min-h-10 min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:opacity-60 [&::-webkit-search-cancel-button]:hidden"
        />
        {text && (
          <button type="button" onClick={() => { setText(""); field.current?.focus(); }} aria-label={t("clear")} data-tooltip={t("clear")} data-testid="search-clear" className={iconButton}>
            <CloseGlyph className="size-4" />
          </button>
        )}
        <AllBoardsToggle on={everywhere} onClick={() => { switchEverywhere(!everywhere, text, board ?? "default"); field.current?.focus(); }} />
      </label>
      {filters && <div className={open ? "board-chip flex min-h-12 shrink-0 items-center !p-0.5 !rotate-0" : "hidden"} data-testid="search-filters">{filters}</div>}
    </div>
  );
}

/** Where the board's search looks: this board, or every board. Pressing it switches to the other, and it shows which is on. */
export function AllBoardsToggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  const t = useTranslations("search");
  const label = t(on ? "scopeAll" : "scopeBoard");
  return (
    <button type="button" onClick={onClick} aria-label={label} data-tooltip={label} data-testid="search-all" data-scope={on ? "all" : "board"} className={iconButton}>
      {on ? <AllBoardsGlyph className="size-5" /> : <OneBoardGlyph className="size-5" />}
    </button>
  );
}
