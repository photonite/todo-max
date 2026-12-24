import type { Facts } from "./filters";
import type { Color } from "./notes";
import type { Kind } from "./kinds";
import type { Status } from "./view";

/** One card as search sees it: a note, a todo or a subtask, with the boards it is on. */
export type SearchCard = {
  id: string;
  kind: Kind;
  title: string;
  description: string | null;
  color: Color;
  paper: string;
  /** The viewer's frame and size for the note, as on a board. */
  frame: string | null;
  size: string | null;
  status: Status | null;
  parentId: string | null;
  /** The note a subtask is under, at the top. For a note, itself. */
  noteId: string;
  noteTitle: string;
  /** Every board the card is on for this person. The default board is null. */
  boards: (string | null)[];
  created_at: string;
  /** What the filters need to know about it. */
  facts: Facts;
};

export type SearchBoard = { id: string | null; name: string; color: Color; shared: boolean; surface: string; tint: string };

/** Every card, or the cards on one board (the default board is null). */
export type Scope = "all" | { board: string | null };

export type Range = [start: number, end: number];
export type Hit = {
  card: SearchCard;
  /** Where the words are in the title, as ranges of the title. */
  title: Range[];
  /** The text around a match in the description, when the title has none, with its own ranges. */
  snippet: { text: string; ranges: Range[] } | null;
  /** 0 a word starts a title word, 1 only inside a title word, 2 only in the description. */
  rank: 0 | 1 | 2;
};

const MARKS = /[̀-ͯؐ-ًؚ-ٰٟۖ-ۭـ]/;
const ARABIC: Record<string, string> = {
  "آ": "ا", "أ": "ا", "إ": "ا", "ٱ": "ا", // alef with madda, hamza, hamza below, wasla
  "ى": "ي", // alef maqsura is read as ya
  "ة": "ه", // ta marbuta is read as ha
};

/** One character in the form used to compare: no case, no accents, no Arabic marks, and the Arabic variants as one letter. May be empty. */
function foldChar(ch: string): string {
  let out = "";
  for (const part of ch.normalize("NFKD")) {
    if (MARKS.test(part)) continue;
    out += ARABIC[part] ?? part.toLocaleLowerCase();
  }
  return out;
}

/** The text in the form used to compare, and for each of its characters where it began in the original. */
function fold(text: string): { text: string; at: number[]; end: number[] } {
  let folded = "";
  const at: number[] = [];
  const end: number[] = [];
  let i = 0;
  for (const ch of text) {
    const f = foldChar(ch);
    for (let k = 0; k < f.length; k++) {
      at.push(i);
      end.push(i + ch.length);
    }
    folded += f;
    i += ch.length;
  }
  return { text: folded, at, end };
}

export const normalize = (text: string) => fold(text).text;

const SPLIT = /[\s\p{P}\p{S}]+/u;
/** The words of a query, in the form used to compare. */
export const words = (query: string): string[] => normalize(query).split(SPLIT).filter(Boolean);

/** The ranges of the original text where the word appears, found in the folded text. */
function find(source: ReturnType<typeof fold>, word: string): { range: Range; atWordStart: boolean }[] {
  const found: { range: Range; atWordStart: boolean }[] = [];
  let from = 0;
  for (;;) {
    const i = source.text.indexOf(word, from);
    if (i < 0) return found;
    const startsWord = i === 0 || SPLIT.test(source.text[i - 1]);
    found.push({ range: [source.at[i], source.end[i + word.length - 1]], atWordStart: startsWord });
    from = i + Math.max(word.length, 1);
  }
}

/** Overlapping or touching ranges as one, in order. */
function merge(ranges: Range[]): Range[] {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const out: Range[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else out.push([r[0], r[1]]);
  }
  return out;
}

const SNIPPET = 90;

function around(text: string, ranges: Range[]): { text: string; ranges: Range[] } {
  const first = ranges[0][0];
  const start = Math.max(0, first - 25);
  const stop = Math.min(text.length, start + SNIPPET);
  const lead = start > 0 ? "…" : "";
  const shown = lead + text.slice(start, stop).replace(/\s+/g, " ") + (stop < text.length ? "…" : "");
  const shift = lead.length - start;
  return {
    text: shown,
    ranges: ranges.filter((r) => r[0] >= start && r[1] <= stop).map((r): Range => [r[0] + shift, r[1] + shift]),
  };
}

/** Whether a card is in the scope: on the chosen board, or anywhere. */
export const inScope = (card: Pick<SearchCard, "boards">, scope: Scope) => scope === "all" || card.boards.includes(scope.board);

/**
 * The cards that every word of the query is in, the title or the description, in any order, with where the words are.
 * Best first: a word starting a title word, then inside one, then the description alone. Notes before subtasks, then the newest.
 */
export function searchCards(cards: readonly SearchCard[], query: string, scope: Scope = "all"): Hit[] {
  const wanted = words(query);
  if (!wanted.length) return [];
  const hits: Hit[] = [];
  for (const card of cards) {
    if (!inScope(card, scope)) continue;
    const title = fold(card.title);
    const body = card.description ? fold(card.description) : null;
    const inTitle = wanted.map((w) => find(title, w));
    const inBody = body ? wanted.map((w) => find(body, w)) : null;
    // Each word has to be somewhere: the title, or else the description.
    const ok = wanted.every((_, i) => inTitle[i].length > 0 || (inBody?.[i].length ?? 0) > 0);
    if (!ok) continue;
    const titleRanges = merge(inTitle.flatMap((list) => list.map((m) => m.range)));
    const bodyRanges = inBody && !titleRanges.length ? merge(inBody.flatMap((list) => list.map((m) => m.range))) : [];
    const allInTitle = inTitle.every((list) => list.length > 0);
    const rank: Hit["rank"] = allInTitle
      ? inTitle.every((list) => list.some((m) => m.atWordStart)) ? 0 : 1
      : titleRanges.length ? 1 : 2;
    const showBody = !titleRanges.length && body && bodyRanges.length;
    hits.push({ card, title: titleRanges, snippet: showBody ? around(card.description!, bodyRanges) : null, rank });
  }
  return hits.sort((a, b) => a.rank - b.rank
    || Number(!!a.card.parentId) - Number(!!b.card.parentId)
    || Date.parse(b.card.created_at) - Date.parse(a.card.created_at));
}

/** The text as pieces, each marked when a range covers it, to draw a match highlighted. */
export function pieces(text: string, ranges: Range[]): { text: string; hit: boolean }[] {
  const out: { text: string; hit: boolean }[] = [];
  let at = 0;
  for (const [a, b] of ranges) {
    if (a > at) out.push({ text: text.slice(at, a), hit: false });
    out.push({ text: text.slice(a, b), hit: true });
    at = b;
  }
  if (at < text.length) out.push({ text: text.slice(at), hit: false });
  return out;
}

/** How much of a description is searched, as on the search page. */
export const SEARCHED = 2000;

/** A card on the open board as the board's search sees it: a note, or a subtask under one at any depth, with its title and description folded once. */
export type BoardCard = { id: string; noteId: string; title: string; text: string };

export const boardCard = (card: { id: string; title: string; description: string | null }, noteId: string): BoardCard => ({
  id: card.id, noteId, title: card.title, text: normalize(`${card.title}\n${card.description?.slice(0, SEARCHED) ?? ""}`),
});

/** For each note the query is in: whether the note itself has it, and the subtasks under it that do. `null` when there is no query. */
export type BoardHits = Map<string, { self: boolean; subtasks: { id: string; title: string }[] }>;

/** The notes on the board that every word of the query is in, through the note itself or a subtask under it. */
export function searchBoard(cards: readonly BoardCard[], query: string): BoardHits | null {
  const wanted = words(query);
  if (!wanted.length) return null;
  const hits: BoardHits = new Map();
  for (const card of cards) {
    if (!wanted.every((w) => card.text.includes(w))) continue;
    const hit = hits.get(card.noteId) ?? { self: false, subtasks: [] };
    if (card.id === card.noteId) hit.self = true;
    else hit.subtasks.push({ id: card.id, title: card.title });
    hits.set(card.noteId, hit);
  }
  return hits;
}

/** Where every word of the query is in the text, as ranges of the original text, matched the way search matches. */
export function matchRanges(text: string, query: string): Range[] {
  const wanted = words(query);
  if (!wanted.length) return [];
  const source = fold(text);
  return merge(wanted.flatMap((w) => find(source, w).map((m) => m.range)));
}
