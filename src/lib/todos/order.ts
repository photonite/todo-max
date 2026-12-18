export const SORTS = ["newest", "oldest", "due", "title", "custom"] as const;
export type Sort = (typeof SORTS)[number];
export const isSort = (value: unknown): value is Sort => (SORTS as readonly unknown[]).includes(value);

type Sortable = { id: string; created_at: string; pinned: boolean; title?: string; due_date?: string | null };

const newest = (a: Sortable, b: Sortable) => Date.parse(b.created_at) - Date.parse(a.created_at);

/**
 * The board's order. Pinned notes are first in every sort. In a custom order a note that is not arranged yet comes before
 * the arranged ones on its side of the line, newest first.
 */
export function orderTodos<T extends Sortable>(todos: T[], sort: Sort = "newest", positions: ReadonlyMap<string, number> = new Map()): T[] {
  const within: Record<Sort, (a: T, b: T) => number> = {
    newest,
    oldest: (a, b) => -newest(a, b),
    // A calendar day sorts as text. No date is last.
    due: (a, b) => (a.due_date ?? "9999-99-99").localeCompare(b.due_date ?? "9999-99-99") || newest(a, b),
    title: (a, b) => (a.title ?? "").localeCompare(b.title ?? "", undefined, { sensitivity: "base" }) || newest(a, b),
    custom: (a, b) => (positions.get(a.id) ?? -Infinity) - (positions.get(b.id) ?? -Infinity) || newest(a, b),
  };
  return [...todos].sort((a, b) => Number(b.pinned) - Number(a.pinned) || within[sort](a, b));
}

/**
 * The ids in the order they are after one is dragged, to the place before `before` (or last). The pinned line holds:
 * pinned notes stay first, so a note dropped on the wrong side of it ends at the nearest place on its own side.
 */
export function moveNote(ids: string[], pinned: ReadonlySet<string>, id: string, before: string | null): string[] {
  const rest = ids.filter((x) => x !== id);
  const at = before === null ? -1 : rest.indexOf(before);
  const moved = at < 0 ? [...rest, id] : [...rest.slice(0, at), id, ...rest.slice(at)];
  return [...moved.filter((x) => pinned.has(x)), ...moved.filter((x) => !pinned.has(x))];
}

export function formatDueDate(value: string, tag = "en-US"): string {
  // A due date is a calendar day: format in UTC so it never shifts with the timezone.
  return new Intl.DateTimeFormat(tag, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

/** Splits an ordered list into what is left to do and what is done, keeping the order in each. */
export function splitDone<T extends { status: string | null }>(todos: T[]) {
  return { active: todos.filter((t) => t.status !== "done"), done: todos.filter((t) => t.status === "done") };
}

/** Both dates are calendar days as YYYY-MM-DD, `today` in the viewer's timezone. */
export function isOverdue(dueDate: string, today: string, status: string | null): boolean {
  return status !== "done" && dueDate < today;
}
