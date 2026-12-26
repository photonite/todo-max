"use client";

import { useSearchParams } from "next/navigation";
import { createContext, useContext, useDeferredValue, useEffect, useMemo, useSyncExternalStore } from "react";
import { matchRanges, searchBoard, type BoardCard, type BoardHits } from "../../../lib/todos/search";
import { Rich } from "@/app/_components/ui/rich";

// The words typed belong to the board they were typed on, for the tab: they survive opening a note and reloading, not another board.
const KEY = "todo-max:search";
export type SavedSearch = { board: string; text: string } | null;
let saved: SavedSearch | undefined;
const listeners = new Set<() => void>();

/** What is typed for this board: nothing when what was saved is another board's. */
export const searchFor = (search: SavedSearch, board: string) => (search?.board === board ? search.text : "");

function read(): SavedSearch {
  if (saved !== undefined) return saved;
  saved = null;
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (value && typeof value === "object" && typeof (value as SavedSearch)!.board === "string" && typeof (value as SavedSearch)!.text === "string") saved = value as SavedSearch;
  } catch {
    // No storage, or something else under our key: nothing typed.
  }
  return saved;
}

function write(next: SavedSearch) {
  saved = next?.text ? next : null;
  try {
    if (saved) sessionStorage.setItem(KEY, JSON.stringify(saved));
    else sessionStorage.removeItem(KEY);
  } catch {
    // The search still works, it just won't survive a reload.
  }
  listeners.forEach((f) => f());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** What is typed now on the board with this key (its id, or "default"). */
export const typedOn = (board: string) => searchFor(read(), board);

type BoardSearch = { board: string | null; text: string; setText: (text: string) => void; hits: BoardHits | null };
const Context = createContext<BoardSearch>({ board: null, text: "", setText: () => {}, hits: null });
export const useBoardSearch = () => useContext(Context);

/** The search of the open board: what is typed, and the notes it is in. `board` is the board's id, null for the default board. */
export function BoardSearchProvider({ board, cards, children }: { board: string | null; cards: BoardCard[]; children: React.ReactNode }) {
  const key = board ?? "default";
  const search = useSyncExternalStore(subscribe, read, () => null);
  const text = searchFor(search, key);
  // Arriving on another board starts it unsearched.
  useEffect(() => {
    const now = read();
    if (now && now.board !== key) write(null);
  }, [key]);
  // Words in the address (a reload or a shared link while searching every board) are the board's words.
  const asked = useSearchParams().get("q");
  useEffect(() => {
    if (asked && !searchFor(read(), key)) write({ board: key, text: asked });
  }, [asked, key]);
  const deferred = useDeferredValue(text);
  const hits = useMemo(() => searchBoard(cards, deferred), [cards, deferred]);
  const value = useMemo(() => ({ board, text, setText: (next: string) => write({ board: key, text: next }), hits }), [board, key, text, hits]);
  useEffect(() => highlightBoard(deferred), [deferred]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/**
 * Under a note's title, the subtask the search found when the note does not draw it: a small note, or one past those it lists.
 * `listed` are the subtasks the note draws.
 */
export function SearchLine({ noteId, listed }: { noteId: string; listed: string[] }) {
  const hit = useBoardSearch().hits?.get(noteId);
  if (!hit || hit.self || hit.subtasks.some((s) => listed.includes(s.id))) return null;
  const sub = hit.subtasks[0];
  if (!sub) return null;
  return <span dir="auto" data-testid="search-line" className="truncate text-xs"><span aria-hidden>↳ </span><mark className="rounded-sm bg-[var(--note-yellow)] px-0.5 text-[#1f1f1f]"><Rich text={sub.title} /></mark></span>;
}

/**
 * Where the words are in text split over pieces (a title is several text nodes when it has links or marks), as
 * [piece, start, end] in each piece, so a match across pieces is marked in each.
 */
export function piecesOf(texts: string[], query: string): [number, number, number][] {
  const out: [number, number, number][] = [];
  const starts = texts.reduce<number[]>((at, t, i) => [...at, i ? at[i - 1] + texts[i - 1].length : 0], []);
  for (const [from, to] of matchRanges(texts.join(""), query)) {
    texts.forEach((t, i) => {
      const s = Math.max(from - starts[i], 0), e = Math.min(to - starts[i], t.length);
      if (s < e) out.push([i, s, e]);
    });
  }
  return out;
}

const MARKED = "[data-testid=todo] :is([data-testid=note-title],[data-testid=note-description],[data-testid=note-subtasks] a,[data-testid=search-line])";

/** Mark the words on the board's notes with a CSS highlight, so no note draws again; again whenever the notes change. */
function highlightBoard(query: string) {
  if (typeof CSS === "undefined" || !("highlights" in CSS)) return;
  const mark = () => {
    const ranges: Range[] = [];
    document.querySelectorAll(MARKED).forEach((el) => {
      const nodes: Text[] = [];
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) nodes.push(walker.currentNode as Text);
      for (const [i, start, end] of piecesOf(nodes.map((n) => n.data), query)) {
        const range = new Range();
        range.setStart(nodes[i], start);
        range.setEnd(nodes[i], end);
        ranges.push(range);
      }
    });
    CSS.highlights.set("board-search", new Highlight(...ranges));
  };
  if (!query.trim()) return void CSS.highlights.delete("board-search");
  mark();
  let frame = 0;
  const seen = new MutationObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(mark);
  });
  seen.observe(document.body, { childList: true, subtree: true, characterData: true });
  return () => {
    seen.disconnect();
    cancelAnimationFrame(frame);
    CSS.highlights.delete("board-search");
  };
}
