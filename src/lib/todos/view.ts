import type { Color, Frame, Paper, Size } from "./notes";
import type { Translate } from "@/i18n/translate";
import { hasStatus, type Kind } from "./kinds";

export type Person = { id: string; name: string; avatar: string | null };
export type Profiles = Map<string, { name: string; avatar: string | null }>;

export function toProfiles(rows: { id: string; display_name: string; avatar_url: string | null }[]): Profiles {
  return new Map(rows.map((p) => [p.id, { name: p.display_name, avatar: p.avatar_url }]));
}

export type Status = "open" | "accepted" | "in_progress" | "done";

export type TodoRow = {
  id: string;
  owner_id: string;
  kind: Kind;
  title: string;
  color: Color;
  paper: Paper;
  description: string | null;
  description_version: number;
  due_date: string | null;
  /** Null for a note. */
  status: Status | null;
  created_at: string;
  todo_pins: { user_id: string }[];
  /** RLS returns the caller's own only. */
  todo_frames?: { frame: Frame }[];
  todo_sizes?: { size: Size }[];
  todo_members: { user_id: string; joined_at: string; ended_at: string | null }[];
  /** RLS returns these to the owner only. */
  todo_invites: { id: string; invited_email: string; accepted_at: string | null; declined_at: string | null; revoked_at: string | null }[];
  todo_links: { revoked_at: string | null }[];
  todo_assignees: { user_id: string }[];
  /** RLS returns these to people who manage the todo only. */
  todo_invite_assignees?: { invite_id: string }[];
  todo_attachments?: { id: string; name: string; url: string; added_by: string | null; created_at: string }[];
};

/** A row of `todo_overview()`: what RLS alone can't say about a todo. */
export type OverviewRow = {
  todo_id: string;
  /** Null for a top-level todo, and equally for a subtask whose parent the caller can't see. */
  parent_id: string | null;
  /** Everyone on the todo, including people who are on it through a todo above it. */
  people: string[];
  manages: boolean;
  /** The part of `people` who are on it through a shared board. */
  board_people: string[];
};

export type Todo = {
  id: string;
  kind: Kind;
  title: string;
  color: Color;
  paper: Paper;
  description: string | null;
  descriptionVersion: number;
  due_date: string | null;
  /** Null for a note. */
  status: Status | null;
  created_at: string;
  pinned: boolean;
  /** The viewer's own frame around the note. */
  frame: Frame | null;
  /** The viewer's own size for the note. Null is normal. */
  size: Size | null;
  role: "owner" | "recipient";
  owner: Person;
  /** Current members, in the order they joined. */
  members: Person[];
  /** Invites nobody has accepted yet. Only populated for the owner. */
  invites: { id: string; email: string; declined: boolean }[];
  linkOn: boolean;
  parentId: string | null;
  /** Everyone on the todo: its owner, then the rest. */
  people: Person[];
  /** Ids of those in `people` who are there through a shared board. */
  boardPeople: string[];
  /** Whether the viewer can rename, delete and invite. */
  manages: boolean;
  assignees: Person[];
  attachments: { id: string; name: string; url: string; addedBy: string | null }[];
  /** Pending invites, to this todo or one above it, that it can be assigned to. Only for people who can see them. */
  invitees: { id: string; email: string; assigned: boolean }[];
  /** Direct subtasks. */
  subtasks: { done: number; total: number };
};

export function toTodos(rows: TodoRow[], overview: OverviewRow[], userId: string, profiles: Profiles): Todo[] {
  const byId = new Map(overview.map((o) => [o.todo_id, o]));
  const counts = new Map<string, { done: number; total: number }>();
  for (const row of rows) {
    const parent = byId.get(row.id)?.parent_id;
    // Only todos are counted: a note under a card is not done or not done.
    if (!parent || !hasStatus(row.kind)) continue;
    const count = counts.get(parent) ?? { done: 0, total: 0 };
    counts.set(parent, { done: count.done + Number(row.status === "done"), total: count.total + 1 });
  }
  const rowById = new Map(rows.map((row) => [row.id, row]));
  const invitees = (row: TodoRow) => {
    const assigned = new Set(row.todo_invite_assignees?.map((a) => a.invite_id));
    const found: Todo["invitees"] = [];
    for (let at: TodoRow | undefined = row; at; at = rowById.get(byId.get(at.id)?.parent_id ?? "")) {
      for (const i of at.todo_invites) if (!i.accepted_at && !i.revoked_at && !i.declined_at) found.push({ id: i.id, email: i.invited_email, assigned: assigned.has(i.id) });
    }
    return found;
  };
  return rows.map((row) => ({ ...toTodo(row, userId, profiles, byId.get(row.id)), invitees: invitees(row), subtasks: counts.get(row.id) ?? { done: 0, total: 0 } }));
}

/** How many todos are under this one, at every level. */
export function countBelow(todos: Pick<Todo, "id" | "parentId">[], id: string): number {
  return todos.filter((t) => t.parentId === id).reduce((n, t) => n + 1 + countBelow(todos, t.id), 0);
}

export function toTodo(row: TodoRow, userId: string, profiles: Profiles, overview?: OverviewRow): Todo {
  const person = (id: string): Person => ({ id, name: profiles.get(id)?.name ?? "Someone", avatar: profiles.get(id)?.avatar ?? null });
  const members = row.todo_members
    .filter((m) => !m.ended_at)
    .sort((a, b) => a.joined_at.localeCompare(b.joined_at))
    .map((m) => person(m.user_id));
  const direct = [row.owner_id, ...members.map((m) => m.id)];
  const inherited = (overview?.people ?? [])
    .filter((id) => !direct.includes(id))
    .map(person)
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    parentId: overview?.parent_id ?? null,
    people: [person(row.owner_id), ...members, ...inherited],
    boardPeople: overview?.board_people ?? [],
    manages: overview?.manages ?? row.owner_id === userId,
    assignees: row.todo_assignees.map((a) => person(a.user_id)).sort((a, b) => a.name.localeCompare(b.name)),
    invitees: [],
    attachments: [...(row.todo_attachments ?? [])]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((a) => ({ id: a.id, name: a.name, url: a.url, addedBy: a.added_by })),
    subtasks: { done: 0, total: 0 },
    id: row.id,
    title: row.title,
    color: row.color,
    paper: row.paper,
    description: row.description,
    descriptionVersion: row.description_version,
    kind: row.kind,
    due_date: row.due_date,
    status: row.status,
    created_at: row.created_at,
    pinned: row.todo_pins.length > 0,
    frame: row.todo_frames?.[0]?.frame ?? null,
    size: row.todo_sizes?.[0]?.size ?? null,
    role: row.owner_id === userId ? "owner" : "recipient",
    owner: person(row.owner_id),
    members,
    invites: row.todo_invites
      .filter((i) => !i.accepted_at && !i.revoked_at)
      .map((i) => ({ id: i.id, email: i.invited_email, declined: !!i.declined_at })),
    linkOn: row.todo_links.some((l) => !l.revoked_at),
  };
}

function list(names: string[], t: Translate) {
  if (names.length === 1) return names[0];
  if (names.length === 2) return t("and", { a: names[0], b: names[1] });
  return t("andMore", { a: names[0], b: names[1], count: names.length - 2 });
}

/** Who else is on the todo, for the line under its title. */
/** `t` is the translator for the "sharing" messages. */
export function sharingLabel(todo: Todo, userId: string, t: Translate): string | null {
  if (todo.role === "recipient") {
    const others = todo.members.filter((m) => m.id !== userId).map((m) => m.name);
    return others.length ? t("fromWith", { owner: todo.owner.name, others: list(others, t) }) : t("from", { owner: todo.owner.name });
  }
  if (todo.members.length) return t("sharedWith", { names: list(todo.members.map((m) => m.name), t) });
  if (todo.linkOn || todo.invites.some((i) => !i.declined)) return t("waiting");
  if (todo.invites.length) return t("declined");
  return null;
}

export function reopenTarget(todo: Pick<Todo, "members">): Status {
  return todo.members.length ? "accepted" : "open";
}

