export type Status = "open" | "accepted" | "in_progress" | "done";

export type TodoRow = {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  description_version: number;
  due_date: string | null;
  status: Status;
  created_at: string;
  todo_pins: { user_id: string }[];
  todo_shares: { recipient_id: string | null; revoked_at: string | null; declined_at: string | null }[];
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
  description: string | null;
  descriptionVersion: number;
  due_date: string | null;
  status: Status;
  created_at: string;
  pinned: boolean;
  role: "owner" | "recipient";
  share: "none" | "pending" | "declined" | "accepted";
  /** The other person on the todo, once a share is accepted. */
  otherName: string | null;
  history: TodoRow["todo_description_history"];
};

export function toTodo(row: TodoRow, userId: string, names: Map<string, string>): Todo {
  const active = row.todo_shares.find((s) => !s.revoked_at);
  const role = row.owner_id === userId ? "owner" : "recipient";
  const otherId = role === "owner" ? active?.recipient_id : row.owner_id;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    descriptionVersion: row.description_version,
    due_date: row.due_date,
    status: row.status,
    created_at: row.created_at,
    pinned: row.todo_pins.length > 0,
    role,
    share: !active ? "none" : active.recipient_id ? "accepted" : active.declined_at ? "declined" : "pending",
    otherName: otherId ? (names.get(otherId) ?? "Someone") : null,
    history: [...row.todo_description_history].sort((a, b) => b.id - a.id),
  };
}

export function reopenTarget(todo: Pick<Todo, "share">): Status {
  return todo.share === "accepted" ? "accepted" : "open";
}
