import type { Status, Todo } from "./view";

/** A note has no status, so it is a group of its own. */
export type StatusGroup = "todo" | "doing" | "done" | "note";
export const STATUS_GROUPS = ["todo", "doing", "done", "note"] as const;
/** Stands for "assigned to nobody" among the selected assignees. */
export const NOBODY = "nobody";

/** What the filters need to know about one note. */
export type Facts = { id: string; status: StatusGroup; owner: string; assignees: string[] };
export type Selection = { status: StatusGroup[]; owners: string[]; assignees: string[] };
export const none: Selection = { status: [], owners: [], assignees: [] };

export const statusGroup = (status: Status | null): StatusGroup =>
  status === null ? "note" : status === "done" ? "done" : status === "in_progress" ? "doing" : "todo";

type Item = Pick<Todo, "id" | "parentId" | "status"> & { owner: { id: string }; assignees: { id: string }[] };

/** `note` is a todo with a note on the board, `all` is everything loaded, to find what is under it. */
export function factsOf(note: Item, all: Item[]): Facts {
  const assignees = new Set<string>();
  const visit = (todo: Item) => {
    for (const p of todo.assignees) assignees.add(p.id);
    for (const t of all) if (t.parentId === todo.id) visit(t);
  };
  visit(note);
  return { id: note.id, status: statusGroup(note.status), owner: note.owner.id, assignees: [...assignees] };
}

/** Choices within one filter widen it, and different filters narrow each other. Done notes are only shown when asked for, or while searching. */
export function matches(facts: Facts, selection: Selection, searching = false): boolean {
  if (selection.status.length ? !selection.status.includes(facts.status) : !searching && facts.status === "done") return false;
  if (selection.owners.length && !selection.owners.includes(facts.owner)) return false;
  if (selection.assignees.length) {
    const who = facts.assignees.length ? facts.assignees : [NOBODY];
    if (!who.some((id) => selection.assignees.includes(id))) return false;
  }
  return true;
}

export const isActive = (s: Selection) => s.status.length + s.owners.length + s.assignees.length > 0;
