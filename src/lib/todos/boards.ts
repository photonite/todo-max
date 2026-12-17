import { COLORS, type Color } from "./notes";
import type { Sort } from "./order";

/** The most boards a person has, the default one included. */
export const MAX_BOARDS = 12;
export const BOARD_NAME_MAX = 40;

/** A board as the person sees it. The default board has no id. */
export type Board = { id: string | null; name: string; color: Color; sort: Sort };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isBoardId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/** Where a board is: the default one is at the main address. */
export const boardHref = (id: string | null) => (id ? `/b/${id}` : "/");

/** A name without the spaces around it, in the form used to compare names. */
export const normalizeName = (name: string) => name.trim().toLocaleLowerCase();

/**
 * The board a todo is shown on for a person. A subtask goes with its parent, however deep, and a todo the person has not placed
 * is on the default board (null). A parent the person cannot see ends the climb, so that todo is placed on its own.
 */
export function boardOf(
  todo: { id: string; parentId?: string | null },
  byId: ReadonlyMap<string, { id: string; parentId?: string | null }>,
  placed: ReadonlyMap<string, string>,
): string | null {
  let current = todo;
  // A todo has no way to be its own ancestor, but a loop must never hang a page.
  for (let i = 0; i < 20; i++) {
    const parent = current.parentId ? byId.get(current.parentId) : undefined;
    if (!parent) break;
    current = parent;
  }
  return placed.get(current.id) ?? null;
}

/** The color for a new board: one the person's boards do not have yet while there is one left. */
export function nextColor(used: readonly Color[]): Color {
  const free = COLORS.filter((c) => !used.includes(c));
  const pool = free.length ? free : COLORS;
  return pool[Math.floor(Math.random() * pool.length)];
}

type Translate = (key: string, values?: Record<string, string | number>) => string;

/** Whether a name can be used for a board, given the names of the person's other boards. */
export function validateBoardName(name: string, others: readonly string[], t: Translate): { ok: true; value: string } | { ok: false; error: string } {
  const value = name.trim();
  if (!value) return { ok: false, error: t("boardNameRequired") };
  if (value.length > BOARD_NAME_MAX) return { ok: false, error: t("boardNameTooLong", { max: BOARD_NAME_MAX }) };
  if (others.some((o) => normalizeName(o) === normalizeName(value))) return { ok: false, error: t("boardNameTaken") };
  return { ok: true, value };
}
