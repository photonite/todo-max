import type { Color, Paper } from "./notes";

export type Person = { id: string; name: string; avatar: string | null };
export type Profiles = Map<string, { name: string; avatar: string | null }>;

export function toProfiles(rows: { id: string; display_name: string; avatar_url: string | null }[]): Profiles {
  return new Map(rows.map((p) => [p.id, { name: p.display_name, avatar: p.avatar_url }]));
}

export type Status = "open" | "accepted" | "in_progress" | "done";

export type TodoRow = {
  id: string;
  owner_id: string;
  title: string;
  color: Color;
  paper: Paper;
  description: string | null;
  description_version: number;
  due_date: string | null;
  status: Status;
  created_at: string;
  todo_pins: { user_id: string }[];
  todo_members: { user_id: string; joined_at: string; ended_at: string | null }[];
  /** RLS returns these to the owner only. */
  todo_invites: { id: string; invited_email: string; accepted_at: string | null; declined_at: string | null; revoked_at: string | null }[];
  todo_links: { revoked_at: string | null }[];
  todo_description_history: {
    id: number;
    author_name: string;
    previous: string | null;
    next: string | null;
    created_at: string;
  }[];
};

export type Todo = {
  id: string;
  title: string;
  color: Color;
  paper: Paper;
  description: string | null;
  descriptionVersion: number;
  due_date: string | null;
  status: Status;
  created_at: string;
  pinned: boolean;
  role: "owner" | "recipient";
  owner: Person;
  /** Current members, in the order they joined. */
  members: Person[];
  /** Invites nobody has accepted yet. Only populated for the owner. */
  invites: { id: string; email: string; declined: boolean }[];
  linkOn: boolean;
  history: TodoRow["todo_description_history"];
};

export function toTodo(row: TodoRow, userId: string, profiles: Profiles): Todo {
  const person = (id: string): Person => ({ id, name: profiles.get(id)?.name ?? "Someone", avatar: profiles.get(id)?.avatar ?? null });
  return {
    id: row.id,
    title: row.title,
    color: row.color,
    paper: row.paper,
    description: row.description,
    descriptionVersion: row.description_version,
    due_date: row.due_date,
    status: row.status,
    created_at: row.created_at,
    pinned: row.todo_pins.length > 0,
    role: row.owner_id === userId ? "owner" : "recipient",
    owner: person(row.owner_id),
    members: row.todo_members
      .filter((m) => !m.ended_at)
      .sort((a, b) => a.joined_at.localeCompare(b.joined_at))
      .map((m) => person(m.user_id)),
    invites: row.todo_invites
      .filter((i) => !i.accepted_at && !i.revoked_at)
      .map((i) => ({ id: i.id, email: i.invited_email, declined: !!i.declined_at })),
    linkOn: row.todo_links.some((l) => !l.revoked_at),
    history: [...row.todo_description_history].sort((a, b) => b.id - a.id),
  };
}

function list(names: string[]) {
  if (names.length <= 2) return names.join(" and ");
  return `${names[0]}, ${names[1]} and ${names.length - 2} more`;
}

/** Who else is on the todo, for the line under its title. */
export function sharingLabel(todo: Todo, userId: string): string | null {
  if (todo.role === "recipient") {
    const others = todo.members.filter((m) => m.id !== userId).map((m) => m.name);
    return `From ${todo.owner.name}${others.length ? `, with ${list(others)}` : ""}`;
  }
  if (todo.members.length) return `Shared with ${list(todo.members.map((m) => m.name))}`;
  if (todo.linkOn || todo.invites.some((i) => !i.declined)) return "Waiting for someone to join";
  if (todo.invites.length) return "Invite declined";
  return null;
}

export function reopenTarget(todo: Pick<Todo, "members">): Status {
  return todo.members.length ? "accepted" : "open";
}

export const statusLabels: Record<Status, string> = { open: "Open", accepted: "Accepted", in_progress: "In progress", done: "Done" };

/** A sentence on what the status means for this todo. */
export function statusHelp(todo: Pick<Todo, "status" | "members">): string {
  switch (todo.status) {
    case "open":
      return todo.members.length ? "Nobody has started this yet." : "Only you are on this so far.";
    case "accepted":
      return "People have joined, nobody has started yet.";
    case "in_progress":
      return "Someone is working on this.";
    case "done":
      return "Finished. Untick it to reopen.";
  }
}
