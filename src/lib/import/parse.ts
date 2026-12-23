import { EXPORT_VERSION } from "@/lib/export/shape";
import { BOARD_NAME_MAX, isSurface, isTint, nameLength, type Surface, type Tint } from "@/lib/todos/boards";
import { hasDue, hasStatus, isKind, type Kind } from "@/lib/todos/kinds";
import { isColor, isFrame, isPaper, isSize, type Color, type Frame, type Paper, type Size } from "@/lib/todos/notes";
import { isSort, type Sort } from "@/lib/todos/order";
import { validateTodo } from "@/lib/todos/validation";

/** The most cards one import makes. Each is several writes one after another, and all must finish within the request's time. */
export const MAX_CARDS = 500;
/** The largest file taken in, in bytes. */
export const MAX_BYTES = 8 * 1024 * 1024;
/** Cards nest this deep, the card itself counted, as the database allows. */
export const MAX_DEPTH = 10;
export const MAX_ATTACHMENTS = 20;
/** A person has no more boards than this, so a file with more cannot be imported whole. */
const MAX_BOARDS_IN_FILE = 12;
const URL_MAX = 2048;
const LABEL_MAX = 200;

/** A card as it will be made: only what import restores, each value already checked. */
export type ImportCard = {
  kind: Kind;
  title: string;
  description: string | null;
  dueDate: string | null;
  /** What a card is at: only a todo is anything but open. "accepted" is a state of someone a todo is shared with, so it comes in open. */
  status: "open" | "in_progress" | "done";
  attachments: { name: string; url: string }[];
  /** Only on a top-level card: a card inside takes its look from the one it is in. */
  look: { color?: Color; paper?: Paper; frame: Frame | null; size: Size | null };
  cards: ImportCard[];
};

export type ImportBoard = { name: string; color: Color | null; sort: Sort; surface: Surface; tint: Tint };
/** A card file has cards; a board file one board and its cards; a file of everything each of its boards with theirs, and in `cards` those in Unsorted. */
export type ImportPlan = { scope: "card" | "board" | "all"; board?: ImportBoard; boards?: { board: ImportBoard; cards: ImportCard[] }[]; cards: ImportCard[] };

/** What the file holds that will not come back. */
export const LEFT_OUT = ["comments", "activity", "people", "arrangement"] as const;
export type LeftOut = (typeof LEFT_OUT)[number];
export type Summary = { cards: number; subcards: number; boards: number; leftOut: LeftOut[] };

/** Why a file was refused, as a key the person's language can say. `card` is the title of the card at fault. */
export type ImportError = { key: "notJson" | "notExport" | "newerVersion" | "tooLarge" | "tooMany" | "tooDeep" | "invalid" | "unfinishedParts"; card?: string; field?: string };
export type Parsed = { ok: true; plan: ImportPlan; summary: Summary } | { ok: false; error: ImportError };

class Refused extends Error {
  constructor(readonly error: ImportError) { super(error.key); }
}
const refuse = (key: ImportError["key"], card?: string, field?: string): never => { throw new Refused({ key, card, field }); };

type Raw = Record<string, unknown>;
const isObject = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
const present = (value: unknown) => Array.isArray(value) ? value.length > 0 : value !== undefined && value !== null;

/** The messages validateTodo gives are its own keys here, so a failure names the field. */
const FIELD: Record<string, string> = { titleRequired: "title", titleMax: "title", descriptionMax: "description", dueDate: "dueDate", pickColor: "color", pickPaper: "paper" };

function attachmentsOf(raw: unknown, title: string): { name: string; url: string }[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > MAX_ATTACHMENTS) return refuse("invalid", title, "attachments");
  return raw.map((a) => {
    if (!isObject(a) || typeof a.url !== "string" || (a.name !== undefined && typeof a.name !== "string")) return refuse("invalid", title, "attachments");
    let url: URL;
    try { url = new URL(a.url.trim()); } catch { return refuse("invalid", title, "attachments"); }
    if (!["http:", "https:"].includes(url.protocol) || url.href.length > URL_MAX) return refuse("invalid", title, "attachments");
    return { name: [...((a.name as string | undefined)?.trim() || url.hostname)].slice(0, LABEL_MAX).join(""), url: url.href };
  });
}

function lookOf(raw: unknown, title: string): ImportCard["look"] {
  if (raw === undefined) return { frame: null, size: null };
  if (!isObject(raw)) return refuse("invalid", title, "arrangement");
  const { color, paper, frame, size } = raw;
  if (color !== undefined && !(typeof color === "string" && isColor(color))) return refuse("invalid", title, "color");
  if (paper !== undefined && !(typeof paper === "string" && isPaper(paper))) return refuse("invalid", title, "paper");
  if (frame !== undefined && frame !== null && !(typeof frame === "string" && isFrame(frame))) return refuse("invalid", title, "frame");
  if (size !== undefined && size !== null && !(typeof size === "string" && isSize(size))) return refuse("invalid", title, "size");
  return { color: color as Color | undefined, paper: paper as Paper | undefined, frame: (frame as Frame | null | undefined) ?? null, size: (size as Size | null | undefined) ?? null };
}

/** Reads one card and what is inside it into a fresh one, so nothing of the file's own is ever carried along. */
function cardOf(raw: unknown, depth: number, top: boolean, seen: { cards: number; left: Set<LeftOut> }): ImportCard {
  if (!isObject(raw)) return refuse("notExport");
  if (depth > MAX_DEPTH) return refuse("tooDeep", typeof raw.title === "string" ? raw.title : undefined);
  if (++seen.cards > MAX_CARDS) return refuse("tooMany");
  const title = typeof raw.title === "string" ? raw.title : "";
  if (typeof raw.title !== "string") return refuse("invalid", title, "title");
  if (!isKind(raw.kind)) return refuse("invalid", title, "kind");
  const kind = raw.kind;
  if (raw.description !== undefined && raw.description !== null && typeof raw.description !== "string") return refuse("invalid", title, "description");
  if (raw.dueDate !== undefined && typeof raw.dueDate !== "string") return refuse("invalid", title, "dueDate");
  if (raw.status !== undefined && typeof raw.status !== "string") return refuse("invalid", title, "status");
  const checked = validateTodo({ title, description: (raw.description as string | null | undefined) ?? "", dueDate: hasDue(kind) ? (raw.dueDate as string | undefined) ?? "" : "" }, (key) => key);
  if (!checked.ok) return refuse("invalid", title, FIELD[checked.error] ?? "title");
  if (raw.cards !== undefined && !Array.isArray(raw.cards)) return refuse("invalid", title, "cards");

  if (present(raw.comments)) seen.left.add("comments");
  if (present(raw.activity)) seen.left.add("activity");
  if (present(raw.people)) seen.left.add("people");
  if (isObject(raw.arrangement) && (raw.arrangement.pinned === true || raw.arrangement.position !== undefined)) seen.left.add("arrangement");

  const status = raw.status;
  if (status !== undefined && !["open", "accepted", "in_progress", "done"].includes(status as string)) return refuse("invalid", title, "status");
  const cards = ((raw.cards as unknown[] | undefined) ?? []).map((c) => cardOf(c, depth + 1, false, seen));
  // The database starts a top-level todo only on a shared board, so an imported one, which is no one else's, comes in open.
  const own = !hasStatus(kind) ? "open" : status === "done" ? "done" : status === "in_progress" && !top ? "in_progress" : "open";
  // The database will not finish a todo before the todos inside it; a file that says so is not one the app made.
  if (own === "done" && cards.some((c) => c.kind === "todo" && c.status !== "done")) return refuse("unfinishedParts", title);
  return {
    kind, title: checked.value.title, description: checked.value.description, dueDate: checked.value.due_date, status: own,
    attachments: attachmentsOf(raw.attachments, title),
    look: top ? lookOf(raw.arrangement, title) : { frame: null, size: null },
    cards,
  };
}

function boardOf(raw: unknown): ImportBoard {
  if (!isObject(raw) || typeof raw.name !== "string") return refuse("notExport");
  const name = raw.name.trim();
  if (!name || nameLength(name) > BOARD_NAME_MAX) return refuse("invalid", name, "name");
  if (!(typeof raw.color === "string" && isColor(raw.color)) && raw.color !== undefined) return refuse("invalid", name, "color");
  if (raw.sort !== undefined && !isSort(raw.sort)) return refuse("invalid", name, "sort");
  if (raw.surface !== undefined && !isSurface(raw.surface)) return refuse("invalid", name, "surface");
  if (raw.tint !== undefined && !isTint(raw.tint)) return refuse("invalid", name, "tint");
  return { name, color: (raw.color as Color | undefined) ?? null, sort: (raw.sort as Sort | undefined) ?? "newest", surface: (raw.surface as Surface | undefined) ?? "dots", tint: (raw.tint as Tint | undefined) ?? "natural" };
}

/**
 * Reads the text of an uploaded file and checks all of it, before anything is made. What comes out holds only what import
 * restores: comments, activity, people and positions are never read into it, only noticed so the preview can say they are left out.
 */
export function parseImport(text: string): Parsed {
  try {
    if (text.length > MAX_BYTES) return refuse("tooLarge");
    let file: unknown;
    try { file = JSON.parse(text); } catch { return refuse("notJson"); }
    if (!isObject(file) || typeof file.exportedAt !== "string" || !Array.isArray(file.cards) || (file.scope !== "card" && file.scope !== "board" && file.scope !== "all")) return refuse("notExport");
    if (typeof file.version !== "number" || !Number.isInteger(file.version) || file.version < 1) return refuse("notExport");
    if (file.version > EXPORT_VERSION) return refuse("newerVersion");
    const scope = file.scope;
    if (scope === "card" && file.cards.length !== 1) return refuse("notExport");
    const board = scope === "board" ? boardOf(file.board) : undefined;
    if (scope === "all" && !Array.isArray(file.boards)) return refuse("notExport");
    if (scope === "all" && (file.boards as unknown[]).length > MAX_BOARDS_IN_FILE) return refuse("tooMany");
    const seen = { cards: 0, left: new Set<LeftOut>() };
    const cards = file.cards.map((c) => cardOf(c, 1, true, seen));
    const boards = scope === "all" ? (file.boards as unknown[]).map((b) => {
      if (!isObject(b) || !Array.isArray(b.cards)) return refuse("notExport");
      return { board: boardOf(b.board), cards: b.cards.map((c) => cardOf(c, 1, true, seen)) };
    }) : undefined;
    const roots = cards.length + (boards?.reduce((n, b) => n + b.cards.length, 0) ?? 0);
    return {
      ok: true,
      plan: { scope, ...(board && { board }), ...(boards && { boards }), cards },
      summary: { cards: seen.cards, subcards: seen.cards - roots, boards: boards ? boards.length : board ? 1 : 0, leftOut: LEFT_OUT.filter((k) => seen.left.has(k)) },
    };
  } catch (error) {
    if (error instanceof Refused) return { ok: false, error: error.error };
    throw error;
  }
}
