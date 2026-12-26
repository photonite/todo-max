import type { Frame } from "../../../lib/todos/notes";
import type { Kind } from "../../../lib/todos/kinds";
import type { Person, Status, Todo } from "../../../lib/todos/view";

/** What the board already knows of a todo: enough to draw its card while the rest loads. */
export type Seed = {
  id: string;
  /** Whoever the board was drawn for. */
  me: string;
  parent: { id: string; title: string } | null;
  title: string;
  description: string | null;
  due: string | null;
  kind: Kind;
  status: Status | null;
  color: string;
  paper: string | null;
  frame: Frame | null;
  pinned: boolean;
  canStart: boolean;
  owner: Person;
  people: Person[];
  assignees: string[];
  subtasks: { title: string; kind: Kind; status: Status | null; count: Todo["subtasks"]; due: string | null; assignees: Person[]; manages: boolean }[];
  attachments: { name: string; url: string }[];
  /** A card that was only just written: nothing else of it is on its way to be shown as loading. */
  fresh?: boolean;
};

/** Cards written a moment ago, by id, as JSON, until their own screen has loaded. */
export const freshSeeds = new Map<string, string>();

export function seedOf(todo: Todo, subtasks: Todo[], userId: string, parent: Seed["parent"] = null): Seed {
  const owner = todo.role === "owner";
  const assignedToMe = todo.assignees.some((p) => p.id === userId);
  return {
    id: todo.id,
    me: userId,
    parent,
    title: todo.title,
    description: todo.description,
    due: todo.due_date,
    kind: todo.kind,
    status: todo.status,
    color: todo.color,
    paper: todo.paper,
    frame: todo.frame,
    pinned: todo.pinned,
    // As the open todo works it out. A subtask is open with other people on it.
    canStart: todo.status === "accepted" ? !owner || assignedToMe : todo.status === "open" && (!!todo.parentId || !owner),
    owner: todo.owner,
    people: todo.people,
    assignees: todo.assignees.map((p) => p.id),
    subtasks: subtasks.map((t) => ({ title: t.title, kind: t.kind, status: t.status, count: t.subtasks, due: t.due_date, assignees: t.assignees, manages: t.manages })),
    attachments: todo.attachments.map((a) => ({ name: a.name, url: a.url })),
  };
}

/** Sent with the id of a card just written, so its screen takes the form's place in the same render. */
export const OPEN_FRESH = "todo:open-fresh";
