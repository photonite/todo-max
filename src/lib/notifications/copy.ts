export type NotificationKind =
  | "accepted"
  | "left"
  | "invite_declined"
  | "started"
  | "done_by_recipient"
  | "reopened_by_recipient"
  | "done_by_owner"
  | "reopened_by_owner"
  | "revoked"
  | "deleted"
  | "commented"
  | "subtask_added"
  | "assigned"
  | "attached";

export type Notification = {
  id: number;
  kind: NotificationKind;
  /** Null once the todo has been deleted. */
  todo_id: string | null;
  actor_name: string;
  todo_title: string;
  created_at: string;
  read_at: string | null;
  /** For `commented`: how many comments it covers, and who wrote them. */
  comment_count: number;
  actor_names: string[];
  /** For `commented`: the start of the latest comment the viewer can still read. */
  preview?: string;
  /** The photo of the person who acted, when the viewer can see who that is. */
  avatar?: string;
};

const phrases: Record<Exclude<NotificationKind, "commented">, (actor: string, title: string) => string> = {
  accepted: (a, t) => `${a} joined “${t}”`,
  left: (a, t) => `${a} left “${t}”`,
  invite_declined: (a, t) => `${a} declined your invite to “${t}”`,
  started: (a, t) => `${a} started working on “${t}”`,
  done_by_recipient: (a, t) => `${a} finished “${t}”`,
  reopened_by_recipient: (a, t) => `${a} reopened “${t}”`,
  done_by_owner: (a, t) => `${a} marked “${t}” as done`,
  reopened_by_owner: (a, t) => `${a} reopened “${t}”`,
  revoked: (a, t) => `${a} stopped sharing “${t}” with you`,
  deleted: (a, t) => `${a} deleted “${t}”`,
  subtask_added: (a, t) => `${a} added the subtask “${t}”`,
  assigned: (a, t) => `${a} gave you “${t}”`,
  attached: (a, t) => `${a} attached a file to “${t}”`,
};

type Described = Pick<Notification, "kind" | "actor_name" | "todo_title"> & Partial<Pick<Notification, "comment_count" | "actor_names">>;

function commented(n: Described): string {
  const names = n.actor_names?.length ? n.actor_names : [n.actor_name];
  const count = n.comment_count ?? 1;
  if (count <= 1) return `${n.actor_name} commented on “${n.todo_title}”`;
  const who = names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} and ${names[1]}` : `${names[0]} and ${names.length - 1} others`;
  return `${who} left ${count} comments on “${n.todo_title}”`;
}

export function describeNotification(n: Described): string {
  if (n.kind === "commented") return commented(n);
  return phrases[n.kind](n.actor_name, n.todo_title);
}
