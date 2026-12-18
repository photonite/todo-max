"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { isActive, matches, none, NOBODY, STATUS_GROUPS, type Selection, type StatusGroup } from "@/lib/todos/filters";
import { searchCards, type SearchBoard, type SearchCard } from "@/lib/todos/search";
import type { Person } from "@/lib/todos/view";
import { Avatar } from "./avatar";
import { Faces, OwnerMark, StatusMark, TargetMark } from "./filters";
import { iconButton } from "./buttons";
import { AllBoardsGlyph, OneBoardGlyph, SearchGlyph } from "./glyphs";
import { Icon, type IconName } from "./icon";
import { SearchResult } from "./search-result";
import { BoardBar } from "./skeleton";

const STATUS_ICON: Record<StatusGroup, IconName> = { todo: "🗒️", doing: "✍️", done: "✅", note: "📝" };
const flip = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
const choice = "relative flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2 motion-safe:transition hover:bg-foreground/[0.07] aria-pressed:bg-foreground/[0.09] aria-pressed:ring-2 aria-pressed:ring-current/60";

/**
 * The full results: every match, grouped by board, with filters of its own (the board's filters are the board's). `board` is the
 * board the person came from, which the search can be narrowed to; it is left out when they came from nowhere.
 */
export function SearchPage({ back, actions, cards, boards, owners, assignees, initialQuery, board, initialOnly }: {
  /** The way back and the account controls, which the server draws. */
  back: React.ReactNode;
  actions: React.ReactNode;
  cards: SearchCard[];
  boards: SearchBoard[];
  owners: Person[];
  assignees: Person[];
  initialQuery: string;
  board?: string;
  initialOnly: boolean;
}) {
  const t = useTranslations("search");
  const tf = useTranslations("filters");
  const [query, setQuery] = useState(initialQuery);
  const [only, setOnly] = useState(initialOnly);
  const [selection, setSelection] = useState<Selection>(none);
  const [tab, setTab] = useState<"status" | "owners" | "assignees" | null>(null);
  const deferred = useDeferredValue(query);
  const typed = deferred.trim().length > 0;
  const boardId = board === undefined ? undefined : board === "default" ? null : board;
  const narrowed = only && boardId !== undefined;

  // The address follows what is typed, so the page can be bookmarked or shared; it is not a navigation.
  function remember(q: string, o: boolean) {
    const url = new URL(window.location.href);
    url.search = new URLSearchParams({ q, scope: o && board !== undefined ? board : "all", ...(board !== undefined && { from: board }) }).toString();
    window.history.replaceState(window.history.state, "", url);
  }

  const found = useMemo(() => searchCards(cards, deferred, narrowed ? { board: boardId ?? null } : "all"), [cards, deferred, narrowed, boardId]);
  // Done cards are findable here, so no status chosen means every status.
  const shown = useMemo(
    () => found.filter((h) => matches(h.card.facts, { ...selection, status: selection.status.length ? selection.status : [...STATUS_GROUPS] })),
    [found, selection],
  );
  const scoped = boards.find((b) => b.id === (boardId ?? null));
  const boardName = scoped?.name ?? t("thisBoard");
  const look = boards.find((b) => b.id === (boardId ?? null)) ?? boards[0];

  const toggle = (name: keyof Selection, value: string) => setSelection((s) => ({ ...s, [name]: flip(s[name] as string[], value) }));
  const people = (name: "owners" | "assignees", list: Person[], label: string) => list.length > (name === "owners" ? 1 : 0) && (
    <div role="group" aria-label={label} className="flex flex-wrap items-center">
      {name === "assignees" && (
        <button type="button" aria-pressed={selection.assignees.includes(NOBODY)} aria-label={t("nobody")} data-tooltip={t("nobody")} onClick={() => toggle("assignees", NOBODY)} className={choice}>
          <span className="text-xs">{t("nobody")}</span>
        </button>
      )}
      {list.map((p) => (
        <button key={p.id} type="button" aria-pressed={selection[name].includes(p.id)} aria-label={p.name} data-tooltip={p.name} onClick={() => toggle(name, p.id)} className={choice}>
          <Avatar name={p.name} url={p.avatar} size={26} />
        </button>
      ))}
    </div>
  );

  return (
    <>
      {/* The field and the filters stay in the header, so they are there while scrolling through the results. */}
      <BoardBar wrap>
        {back}
        <form role="search" action="/search" onSubmit={(e) => e.preventDefault()} className="contents">
          <div className="board-chip flex min-h-12 min-w-[11rem] flex-1 items-center gap-1 !p-0.5 max-sm:order-2 max-sm:basis-full sm:max-w-md">
            <SearchGlyph className="ms-2 size-5 shrink-0 opacity-60" />
            <input
              type="search"
              name="q"
              autoFocus={!initialQuery}
              value={query}
              onChange={(e) => { setQuery(e.target.value); remember(e.target.value, only); }}
              aria-label={t("field")}
              placeholder={narrowed ? t("placeholderBoard", { board: boardName }) : t("placeholder")}
              dir="auto"
              data-testid="search-page-field"
              className="min-h-10 min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:opacity-60"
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
                onClick={() => { setOnly(!only); remember(query, !only); }}
                className={`${iconButton} ${only ? "before:!bg-foreground/15 before:!opacity-100" : ""}`}
              >
                {only ? <OneBoardGlyph className="size-6" /> : <AllBoardsGlyph className="size-6" />}
              </button>
            )}
          </div>
          {/* The same compact filter as the board's: a pill of three buttons, and the choices of the selected one beside it. */}
          <div className="board-chip flex min-h-12 items-center gap-1 !p-0.5 max-sm:order-3 max-sm:basis-full" data-testid="search-filters" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setTab(null); }}>
            <div role="tablist" aria-label={t("statusGroup")} className="flex shrink-0 rounded-full bg-foreground/[0.08] p-0.5">
              {([
                ["status", t("statusGroup"), <StatusMark key="s" groups={selection.status} />, selection.status.length],
                ...(owners.length > 1 ? [["owners", t("ownerGroup"), selection.owners.length ? <Faces key="o" ids={selection.owners} people={owners} /> : <OwnerMark key="o" />, selection.owners.length] as const] : []),
                ...(assignees.length > 0 ? [["assignees", t("assigneeGroup"), selection.assignees.length ? <Faces key="a" ids={selection.assignees} people={assignees} /> : <TargetMark key="a" />, selection.assignees.length] as const] : []),
              ] as const).map(([name, label, mark]) => (
                <button key={name} type="button" role="tab" aria-selected={tab === name} aria-label={label} data-tooltip={label} data-testid={`search-tab-${name}`} onClick={() => setTab(tab === name ? null : name)} className={`${choice} ${tab === name ? "!bg-[#fffdf5] text-[#262420] shadow-sm" : ""}`}>
                  {mark}
                </button>
              ))}
            </div>
            {tab === "status" && (
              <div role="group" aria-label={t("statusGroup")} className="flex items-center">
                {STATUS_GROUPS.map((g) => (
                  <button key={g} type="button" aria-pressed={selection.status.includes(g)} aria-label={g === "note" ? t("note") : tf(g)} data-tooltip={g === "note" ? t("note") : tf(g)} data-testid={`search-status-${g}`} onClick={() => toggle("status", g)} className={choice}>
                    <Icon e={STATUS_ICON[g]} className="size-6" />
                  </button>
                ))}
              </div>
            )}
            {tab === "owners" && people("owners", owners, t("ownerGroup"))}
            {tab === "assignees" && people("assignees", assignees, t("assigneeGroup"))}
            {isActive(selection) && (
              <button type="button" aria-label={t("clearFilters")} data-tooltip={t("clearFilters")} onClick={() => setSelection(none)} className={`${iconButton} !size-9 !text-base`}>✕</button>
            )}
          </div>
        </form>
        <div className="ms-auto flex items-center gap-1 max-sm:order-1">{actions}</div>
      </BoardBar>
    <main className="mx-auto mt-6 flex w-full max-w-6xl flex-col gap-4" data-testid="search-page">
      <h2 className="sr-only">{t("title")}</h2>
      <div aria-live="polite" className="flex flex-col gap-4">
        {/* The board is there whatever the result, so an empty search is a board with a note on it. */}
        <section aria-label={t("title")} data-testid="search-board" data-surface={look.surface} data-tint={look.tint} className="board-card !gap-3 !p-6 !border-[9px] min-h-[calc(100dvh-11rem)] sm:!p-10">
          {!typed ? (
            <div data-color="yellow" data-testid="search-page-hint" className="note mx-auto mt-6 flex w-60 -rotate-2 flex-col gap-2 p-6 text-center"><p className="font-hand text-2xl">{t("hint")}</p></div>
          ) : found.length === 0 ? (
            <div role="status" data-color="yellow" data-testid="search-page-none" className="note mx-auto mt-6 flex w-60 -rotate-2 flex-col items-center gap-2 p-6 text-center">
              <p dir="auto" className="font-hand text-2xl">{t("none", { query: deferred.trim() })}</p>
              {narrowed && <button type="button" className="text-sm underline" onClick={() => { setOnly(false); remember(query, false); }}>{t("widen")}</button>}
            </div>
          ) : shown.length === 0 ? (
            <div role="status" data-color="blue" data-testid="search-page-filtered" className="note mx-auto mt-6 flex w-60 rotate-1 flex-col items-center gap-2 p-6 text-center">
              <p className="font-hand text-2xl">{t("nothingFiltered")}</p>
              <button type="button" className="text-sm underline" onClick={() => setSelection(none)}>{t("clearFilters")}</button>
            </div>
          ) : (
            <>
              <p role="status" className="note-muted px-1 pb-4 text-sm" data-testid="search-count">{t("results", { count: shown.length })}</p>
              <ul className="grid grid-cols-2 items-start gap-x-5 gap-y-8 sm:grid-cols-3 sm:gap-x-8 sm:gap-y-9 lg:grid-cols-4">
                {shown.map((hit) => (
                  <li key={hit.card.id} className={hit.card.size === "large" ? "col-span-2" : ""}>
                    <SearchResult hit={hit} boards={boards} preferred={boardId} pinned showBoard />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </main>
    </>
  );
}
