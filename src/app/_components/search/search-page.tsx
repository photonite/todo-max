"use client";

import { useDeferredValue, useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";
import { matches, none, STATUS_GROUPS } from "../../../lib/todos/filters";
import { searchCards } from "../../../lib/todos/search";
import { chooseFilters, useSelection } from "@/app/_components/board/filters";
import { useBoardSearch } from "./board-search";
import { useAllBoards, useEverywhere, warmAllBoards, type AllBoards } from "./search-handoff";
import { SearchResult } from "./search-result";
import { NotesSkeleton } from "@/app/_components/card/skeleton";

/**
 * The board's notes, or, while its search looks through every board, every board's matches in their place. The header above
 * stays as it is either way: only this part of the page changes.
 */
export function EverywhereSwap({ children }: { children: React.ReactNode }) {
  const on = useEverywhere();
  const data = useAllBoards();
  // Arriving with every board in the address (a reload, a shared link), they are read now.
  useEffect(() => {
    if (on) void warmAllBoards();
  }, [on]);
  return (
    <>
      <div className={on ? "hidden" : "contents"}>{children}</div>
      {on && (data ? <Everywhere data={data} /> : <div className="pt-4"><NotesSkeleton /></div>)}
    </>
  );
}

/** Every board's cards that have the words, filtered as the board is: done cards are findable, so no status means every one. */
export function useEverywhereFound(data: AllBoards | null) {
  const { text } = useBoardSearch();
  const deferred = useDeferredValue(text);
  const found = useMemo(() => (data ? searchCards(data.cards, deferred, "all") : []), [data, deferred]);
  return { found, query: deferred };
}

function Everywhere({ data }: { data: AllBoards }) {
  const t = useTranslations("search");
  const { board } = useBoardSearch();
  const selection = useSelection();
  const { found, query: deferred } = useEverywhereFound(data);
  const typed = deferred.trim().length > 0;
  const shown = useMemo(
    () => found.filter((h) => matches(h.card.facts, { ...selection, status: selection.status.length ? selection.status : [...STATUS_GROUPS] })),
    [found, selection],
  );
  return (
    <main className="flex w-full flex-col gap-4 pt-4" data-testid="search-page">
      <h2 className="sr-only">{t("title")}</h2>
      <div aria-live="polite" className="flex flex-col gap-4">
        <section aria-label={t("title")} data-testid="search-board">
          {!typed ? (
            <div data-color="yellow" data-testid="search-page-hint" className="note mx-auto mt-6 flex w-60 -rotate-2 flex-col gap-2 p-6 text-center"><p className="font-hand text-2xl">{t("hint")}</p></div>
          ) : found.length === 0 ? (
            <div role="status" data-color="yellow" data-testid="search-page-none" className="note mx-auto mt-6 flex w-60 -rotate-2 flex-col items-center gap-2 p-6 text-center">
              <p dir="auto" className="font-hand text-2xl">{t("none", { query: deferred.trim() })}</p>
            </div>
          ) : shown.length === 0 ? (
            <div role="status" data-color="blue" data-testid="search-page-filtered" className="note mx-auto mt-6 flex w-60 rotate-1 flex-col items-center gap-2 p-6 text-center">
              <p className="font-hand text-2xl">{t("nothingFiltered")}</p>
              <button type="button" className="text-sm underline" onClick={() => chooseFilters(none)}>{t("clearFilters")}</button>
            </div>
          ) : (
            <>
              <p role="status" className="note-muted px-1 pb-4 text-sm" data-testid="search-count">{t("results", { count: shown.length })}</p>
              <ul className="grid grid-cols-2 items-start gap-x-6 gap-y-8 pt-4 sm:grid-cols-3 sm:gap-x-10 sm:gap-y-9 lg:grid-cols-4">
                {shown.map((hit) => (
                  <li key={hit.card.id} className={hit.card.size === "large" ? "col-span-2" : ""}>
                    <SearchResult hit={hit} boards={data.boards} preferred={board} showBoard />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
