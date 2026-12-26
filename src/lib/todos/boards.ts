import { COLORS, isColor, type Color } from "./notes";
import { isSort, type Sort } from "./order";

/** The most boards a person has, the default one included. */
export const MAX_BOARDS = 12;
export const BOARD_NAME_MAX = 40;

/** The backdrop behind a board's notes. Dots is what every board looked like before there was a choice. */
export const SURFACES = ["dots", "grid", "ruled", "linen", "cork", "wood", "bamboo", "felt", "glass", "styrofoam", "baize", "chalkboard", "plain"] as const;
export type Surface = (typeof SURFACES)[number];
export const isSurface = (value: unknown): value is Surface => (SURFACES as readonly unknown[]).includes(value);

/** The color of a surface, chosen apart from its pattern. Natural is each pattern's own color. */
export const TINTS = ["natural", "white", "amber", "sage", "teal", "indigo", "rose", "slate"] as const;
export type Tint = (typeof TINTS)[number];
export const isTint = (value: unknown): value is Tint => (TINTS as readonly unknown[]).includes(value);

/** A board as the person sees it. The default board has no id, and Unsorted, which is not stored, has the id UNSORTED. */
export type Board = { id: string | null; name: string; color: Color; sort: Sort; surface: Surface; tint: Tint; isShared?: boolean; shareOrder?: boolean; shareStyling?: boolean; guest?: boolean; canManage?: boolean; ownerId?: string; unsorted?: boolean };

type DefaultPreference = { sort?: unknown; default_name?: string | null; default_color?: string | null; default_surface?: string | null; default_surface_tint?: string | null } | null;
type BoardRow = { id: string; name: string; color: string; sort: unknown; surface?: string | null; surface_tint?: string | null; is_shared?: boolean; share_order?: boolean; share_styling?: boolean };
type SharedBoardRow = Omit<BoardRow, "sort" | "is_shared"> & { owner_id: string };

/** The person's boards in order: the default one, which is kept on their preferences, and then their own. */
export function buildBoards(preference: DefaultPreference, rows: BoardRow[], defaultName: string): Board[] {
  return [
    {
      id: null,
      name: preference?.default_name ?? defaultName,
      color: isColor(preference?.default_color ?? "") ? (preference!.default_color as Color) : "yellow",
      sort: isSort(preference?.sort) ? preference.sort : "newest",
      surface: isSurface(preference?.default_surface) ? preference.default_surface : "dots",
      tint: isTint(preference?.default_surface_tint) ? preference.default_surface_tint : "natural",
    },
    ...rows.map((b) => ({ id: b.id, name: b.name, color: b.color as Color, sort: isSort(b.sort) ? b.sort : "newest", surface: isSurface(b.surface) ? b.surface : "dots", tint: isTint(b.surface_tint) ? b.surface_tint : "natural", ...(b.is_shared && { isShared: true, shareOrder: !!b.share_order, shareStyling: !!b.share_styling }) }) as Board),
  ];
}

export function buildSharedBoards(rows: SharedBoardRow[], sorts: { board_id: string; sort: unknown }[]): Board[] {
  const personalSorts = new Map(sorts.map((s) => [s.board_id, s.sort]));
  return rows.map((row) => {
    if (!isColor(row.color)) throw new Error("Invalid shared board color.");
    const sort = personalSorts.get(row.id);
    return {
      id: row.id, name: row.name, color: row.color, sort: isSort(sort) ? sort : "newest",
      surface: isSurface(row.surface) ? row.surface : "dots", tint: isTint(row.surface_tint) ? row.surface_tint : "natural",
      isShared: true, shareOrder: !!row.share_order, shareStyling: !!row.share_styling, guest: true, ownerId: row.owner_id,
    };
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isBoardId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/** Where a board is: the default one is at the main address. */
export const boardHref = (id: string | null) => (id ? `/b/${id}` : "/");

/** `origin` is the personal board, "focus" or "unsorted" the card was opened from, so closing it goes back there. */
export function todoHref(id: string, board: string | null, fromBoard = false, origin: string | null = null) {
  const query = new URLSearchParams();
  if (board) query.set("board", board);
  if (fromBoard) query.set("from", "board");
  if (origin) query.set("in", origin);
  const suffix = query.toString();
  return `/t/${id}${suffix ? `?${suffix}` : ""}`;
}

/** A name without the spaces around it, in the form used to compare names. */
export const normalizeName = (name: string) => name.trim().toLocaleLowerCase();

type Node = { id: string; parentId?: string | null };

function rootOf(todo: Node, byId: ReadonlyMap<string, Node>): Node {
  let current = todo;
  // A todo has no way to be its own ancestor, but a loop must never hang a page.
  for (let i = 0; i < 20; i++) {
    const parent = current.parentId ? byId.get(current.parentId) : undefined;
    if (!parent) break;
    current = parent;
  }
  return current;
}

/**
 * The board a todo is in for a shared board's collection, or null when it is not placed. A subtask goes with its parent, however deep.
 * A parent the person cannot see ends the climb, so that todo is placed on its own.
 */
export function boardOf(todo: Node, byId: ReadonlyMap<string, Node>, placed: ReadonlyMap<string, string>): string | null {
  return placed.get(rootOf(todo, byId).id) ?? null;
}

/** Where cards that have not been assigned a board are shown. It is not stored and is not a board the person can edit. */
export const UNSORTED = "unsorted";

/** Where to go after leaving or deleting a shared board: to where the person's own cards went, or the default board when they had none or are gone. */
export const afterDeparture = (choice: string | null, board: string | null) =>
  choice === "keep" || choice === "unsorted" ? `/b/${UNSORTED}` : choice === "board" && board ? `/b/${board}` : "/";

/** A person's placements: for each todo, the boards it is on, with null for Focus. A todo with none is in Unsorted. */
export type Placements = ReadonlyMap<string, readonly (string | null)[]>;

// A card on a shared board is placed there, so it is not in Unsorted.
export function buildPlacements(boardRows: { todo_id: string; board_id: string }[], focusRows: { todo_id: string }[], sharedRows: { todo_id: string; board_id: string }[] = []): Placements {
  const placed = new Map<string, (string | null)[]>();
  const add = (todo: string, board: string | null) => placed.set(todo, [...(placed.get(todo) ?? []), board]);
  for (const r of [...boardRows, ...sharedRows]) add(r.todo_id, r.board_id);
  for (const r of focusRows) add(r.todo_id, null);
  return placed;
}

/** The boards a todo is on for a person, null for Focus; none means Unsorted. A subtask goes with its parent. */
export function placesOf(todo: Node, byId: ReadonlyMap<string, Node>, placed: Placements): readonly (string | null)[] {
  return placed.get(rootOf(todo, byId).id) ?? [];
}

/** Whether a todo is on a board for a person: a board id, null for Focus, or UNSORTED for a todo with no placement. */
export function onBoard(todo: Node, byId: ReadonlyMap<string, Node>, placed: Placements, board: string | null): boolean {
  const here = placesOf(todo, byId, placed);
  return board === UNSORTED ? here.length === 0 : here.includes(board);
}

/** The color for a new board: one the person's boards do not have yet while there is one left. */
export function nextColor(used: readonly Color[]): Color {
  const free = COLORS.filter((c) => !used.includes(c));
  const pool = free.length ? free : COLORS;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** How long a name is as the database counts it: a drawn emoji is one character, not the two or more a string counts. */
export const nameLength = (name: string) => [...name].length;

/** A name cut to the longest a board can have, never in the middle of an emoji. */
export const clipName = (name: string) => [...name].slice(0, BOARD_NAME_MAX).join("");

type Translate = (key: string, values?: Record<string, string | number>) => string;

/** Whether a name can be used for a board, given the names of the person's other boards. */
export function validateBoardName(name: string, others: readonly string[], t: Translate): { ok: true; value: string } | { ok: false; error: string } {
  const value = name.trim();
  if (!value) return { ok: false, error: t("boardNameRequired") };
  if (nameLength(value) > BOARD_NAME_MAX) return { ok: false, error: t("boardNameTooLong", { max: BOARD_NAME_MAX }) };
  if (others.some((o) => normalizeName(o) === normalizeName(value))) return { ok: false, error: t("boardNameTaken") };
  return { ok: true, value };
}

/** Where cards with no board are shown: last, with a fixed look, and nothing about it can be edited. */
export const unsortedBoard = (name: string): Board => ({ id: UNSORTED, name, color: "yellow", sort: "newest", surface: "dots", tint: "natural", unsorted: true });

/** The most cards one batch placement takes. */
export const BATCH_LIMIT = 200;
/** What a batch placement did to one card: took_off and put_on say what changed, so an undo puts back exactly that. */
export type CardOutcome = { id: string; outcome: "done" | "already" | "skipped"; tookOff: boolean; putOn: boolean };
