"use client";

import { useTrackedRouter, useTrackedTransition } from "./fetch-activity";
import Link from "next/link";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { loadSearchCorpus } from "../(app)/search-actions";
import { searchCards, type SearchBoard, type SearchCard } from "@/lib/todos/search";
import { iconButton } from "./buttons";
import { useFiltering } from "./filters";
import { AllBoardsGlyph, OneBoardGlyph, SearchGlyph } from "./glyphs";
import { boardFor, resultHref, SearchResult } from "./search-result";
import * as HeaderArt from "./art/header";

/** How many matches the quick search shows before it offers the search page. */
const SHOWN = 6;

/** A board as it is written in the address of the search page. */
export const boardKey = (board: string | null) => (board === null ? "default" : board);

/**
 * The quick search: an icon in the header, or Ctrl or Cmd and K, opens a field with the best few matches among every card the
 * person can see. `board` is the board that is open, so the search can be narrowed to it; leave it out when there is none.
 */
export function SearchBox({ board, filters, view }: { board?: string | null; filters?: React.ReactNode; view?: React.ReactNode }) {
  const t = useTranslations("search");
  const filtering = useFiltering();
  const router = useTrackedRouter();
  const menu = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [corpus, setCorpus] = useState<{ cards: SearchCard[]; boards: SearchBoard[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState(false);
  const [active, setActive] = useState(0);
  const [loading, startLoading] = useTrackedTransition();
  const deferred = useDeferredValue(query);
  const narrowed = only && board !== undefined;
  const hits = useMemo(() => (corpus ? searchCards(corpus.cards, deferred, narrowed ? { board: board ?? null } : "all") : []), [corpus, deferred, narrowed, board]);
  const shown = hits.slice(0, SHOWN);
  const scoped = corpus?.boards.find((b) => b.id === (board ?? null));
  const boardName = scoped?.name ?? t("thisBoard");
  const everything = `/search?${new URLSearchParams({ q: query.trim(), scope: narrowed ? boardKey(board ?? null) : "all", ...(board !== undefined && { from: boardKey(board) }) })}`;
  // The matches, and the link to all of them after.
  const rows = shown.length + (hits.length ? 1 : 0);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k") return;
      const el = menu.current;
      // Under an open note the header is out of reach.
      if (!el || el.closest("[inert]")) return;
      e.preventDefault();
      if (el.matches(":popover-open")) el.hidePopover();
      else el.showPopover();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function onToggle(e: React.ToggleEvent<HTMLDivElement>) {
    if (e.newState !== "open") return;
    setActive(0);
    field.current?.focus();
    // What is searched is read each time it opens, so it is never older than the visit.
    startLoading(async () => {
      try {
        setCorpus(await loadSearchCorpus());
        setFailed(false);
      } catch {
        setFailed(true);
      }
    });
  }

  const close = () => menu.current?.hidePopover();
  const open = (index: number) => {
    close();
    if (index < shown.length) router.push(resultHref(shown[index], boardFor(shown[index].card.boards, board)));
    else router.push(everything);
  };

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!rows) return;
      e.preventDefault();
      setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + rows) % rows);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (rows) open(Math.min(active, rows - 1));
      else if (query.trim()) {
        close();
        router.push(everything);
      }
    }
  }

  const typed = deferred.trim().length > 0;
  return (
    <>
      <button type="button" popoverTarget="search-menu" aria-label={t("open")} data-tooltip={t("openTip")} data-testid="search-open" data-filtering={filtering || undefined} className={`${iconButton} ${filtering ? "before:!bg-foreground/15 before:!opacity-100" : ""}`}>
        <HeaderArt.Find className="size-6" />
        {filtering && <span aria-hidden className="absolute end-1.5 top-1.5 size-2.5 rounded-full bg-[var(--note-pink)] ring-1 ring-black/30" />}
      </button>
      <div ref={menu} id="search-menu" popover="auto" onToggle={onToggle} data-testid="search-menu" data-surface="cork" className="board-card search-board menu w-[min(46rem,calc(100vw-2rem))] text-sm">
        {/* The words, and the filters to the right of them. */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="board-chip flex min-h-[3.25rem] min-w-0 flex-1 items-center gap-1 !p-1 sm:min-w-[15rem]">
          <SearchGlyph className="ms-2 size-5 shrink-0 opacity-60" />
          <input
            ref={field}
            type="search"
            role="combobox"
            aria-expanded={rows > 0}
            aria-controls="search-results"
            aria-activedescendant={rows && active < shown.length ? `search-result-${active}` : undefined}
            aria-label={t("field")}
            placeholder={narrowed ? t("placeholderBoard", { board: boardName }) : t("placeholder")}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={onKeyDown}
            dir="auto"
            data-testid="search-field"
            className="min-h-11 min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:opacity-60"
          />
          {narrowed && scoped && (
            <span data-color={scoped.color} data-testid="search-scope-name" className="max-w-[9rem] shrink-0 truncate rounded-sm bg-[var(--note)] px-2 py-0.5 text-xs text-[#1f1f1f] shadow-sm">{scoped.name}</span>
          )}
          {board !== undefined && (
            <button
              type="button"
              aria-pressed={only}
              aria-label={t(only ? "scopeBoard" : "scopeAll", { board: boardName })}
              data-tooltip={t(only ? "scopeBoard" : "scopeAll", { board: boardName })}
              data-testid="search-scope"
              onClick={() => { setOnly(!only); setActive(0); field.current?.focus(); }}
              className={`${iconButton} ${only ? "before:!bg-foreground/15 before:!opacity-100" : ""}`}
            >
              {only ? <OneBoardGlyph className="size-6" /> : <AllBoardsGlyph className="size-6" />}
            </button>
          )}
        </div>
          {filters && <div className="board-chip flex min-h-[3.25rem] max-w-full items-center !p-1 max-sm:w-full" data-testid="search-filter-panel">{filters}</div>}
        </div>
        {view && <div data-testid="search-view" className="board-chip flex items-center justify-between gap-2 !p-1 sm:hidden">{view}</div>}
        <div>
          {failed ? (
            <p role="alert" className="board-chip px-2 py-3 text-danger">{t("errorLoad")}</p>
          ) : !corpus && loading ? (
            <p role="status" className="board-chip px-2 py-3 opacity-70">{t("looking")}</p>
          ) : !typed ? (
            <p className="board-chip px-2 py-3 opacity-70">{t("hint")}</p>
          ) : hits.length === 0 ? (
            <div role="status" className="board-chip flex flex-col items-start gap-1 px-2 py-3">
              <p dir="auto" data-testid="search-none">{t("none", { query: deferred.trim() })}</p>
              {narrowed && (
                <button type="button" className="underline" onClick={() => setOnly(false)}>{t("widen")}</button>
              )}
            </div>
          ) : (
            <ul id="search-results" role="listbox" aria-label={t("title")} className="flex flex-col">
              {shown.map((hit, i) => (
                <li key={hit.card.id} role="none">
                  <SearchResult hit={hit} boards={corpus!.boards} preferred={board} id={`search-result-${i}`} role="option" active={i === active} onOpen={close} />
                </li>
              ))}
              <li role="none">
                <Link href={everything} onClick={close} data-testid="search-all" data-active={active === shown.length || undefined} className="board-chip block p-2 text-center underline data-[active]:outline data-[active]:outline-2 data-[active]:outline-foreground hover:brightness-95">
                  {t("seeAll", { count: hits.length })}
                </Link>
              </li>
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
