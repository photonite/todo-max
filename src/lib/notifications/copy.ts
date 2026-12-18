import type { Translate } from "@/i18n/translate";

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
  | "attached"
  | "board_joined"
  | "board_left"
  | "board_invited"
  | "todo_invited";

export type Notification = {
  id: number;
  kind: NotificationKind;
  /** Null once the todo has been deleted. */
  todo_id: string | null;
  /** For a member joining or leaving: the board, null once it is deleted. */
  board_id?: string | null;
  /** For a board invitation: the invitation, while it can still be accepted. */
  invite_id?: string | null;
  /** For a todo invitation: the invitation, while it can still be accepted. */
  todo_invite_id?: string | null;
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

type Described = Pick<Notification, "kind" | "actor_name" | "todo_title"> & Partial<Pick<Notification, "comment_count" | "actor_names">>;

function commented(n: Described, t: Translate): string {
  const names = n.actor_names?.length ? n.actor_names : [n.actor_name];
  const count = n.comment_count ?? 1;
  if (count <= 1) return t("commentedOne", { actor: n.actor_name, title: n.todo_title });
  const who = names.length === 1 ? names[0] : names.length === 2 ? t("twoNames", { a: names[0], b: names[1] }) : t("manyNames", { a: names[0], count: names.length - 1 });
  return t("commentedMany", { who, count, title: n.todo_title });
}

/** The sentence for a notification, in the language of `t` (the "notifications" messages). */
export function describeNotification(n: Described, t: Translate): string {
  if (n.kind === "commented") return commented(n, t);
  return t(n.kind, { actor: n.actor_name, title: n.todo_title });
}
