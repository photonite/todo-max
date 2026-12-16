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
  | "deleted";

export type Notification = {
  id: number;
  kind: NotificationKind;
  /** Null once the todo has been deleted. */
  todo_id: string | null;
  actor_name: string;
  todo_title: string;
  created_at: string;
  read_at: string | null;
};

const phrases: Record<NotificationKind, (actor: string, title: string) => string> = {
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
};

export function describeNotification(n: Pick<Notification, "kind" | "actor_name" | "todo_title">): string {
  return phrases[n.kind](n.actor_name, n.todo_title);
}
