import { intlTag, type Translate } from "@/i18n/translate";

export type ActivityKind =
  | "created" | "renamed" | "due_date" | "description"
  | "started" | "done" | "reopened" | "undone"
  | "accepted" | "joined" | "left" | "removed"
  | "invited" | "withdrew" | "declined"
  | "link_on" | "link_replaced" | "link_off"
  | "comment_edited" | "comment_deleted"
  | "subtask_added" | "subtask_done" | "subtask_reopened" | "subtask_deleted"
  | "assigned" | "unassigned"
  | "attached" | "detached"
  | "kind_changed" | "pinned" | "unpinned";

export type ActivityRow = {
  id: number;
  kind: ActivityKind;
  actor_id: string | null;
  actor_name: string | null;
  subject_id: string | null;
  subject_name: string | null;
  previous: string | null;
  next: string | null;
  created_at: string;
  /** Joined through RLS, so it is present for the todo's owner and null for members. */
  todo_invites: { invited_email: string } | null;
};

export const ACTIVITY_COLUMNS =
  "id, kind, actor_id, actor_name, subject_id, subject_name, previous, next, created_at, todo_invites(invited_email)";

/** The tag dates are written with: day first in English, as the activity has always been. */
export const dayTag = (locale: string) => (locale === "en" ? "en-GB" : intlTag(locale));

function day(date: string | null, tag: string) {
  if (!date) return "";
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(tag, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** One entry as a sentence, from the point of view of `viewerId`. `t` is the "activity" messages; `tag` how dates are written. */
export function sentence(row: ActivityRow, viewerId: string, t: Translate, tag = "en-GB", isolate = false): string {
  // Names and titles are written in any script: isolated, they cannot pull the words around them out of order.
  const own = (text: string) => (isolate ? `\u2068${text}\u2069` : text);
  // Some languages say "you created" differently from "Ana created": the messages can choose on this.
  const self = row.actor_id === viewerId ? "yes" : "no";
  const say = (key: string, values: Record<string, string | number> = {}) => t(key, { ...values, self });
  const who = row.actor_id === viewerId ? t("You") : row.actor_name ? own(row.actor_name) : t("Someone");
  const email = row.todo_invites?.invited_email ? own(row.todo_invites.invited_email) : undefined;
  const target = row.subject_id === viewerId ? t("you") : row.subject_name ? own(row.subject_name) : t("someone");
  const title = row.next ? own(row.next) : row.next;
  switch (row.kind) {
    case "due_date":
      if (!row.next) return say("dueRemoved", { who });
      return say(row.previous ? "dueChanged" : "dueSet", { who, date: day(row.next, tag) });
    case "removed": return say("removed", { who, target });
    case "invited": return say("invited", { who, email: email ?? t("someone") });
    case "withdrew": return email ? say("withdrewEmail", { who, email }) : say("withdrew", { who });
    case "declined": return email ? say("declinedEmail", { email }) : say("declined");
    case "comment_deleted": {
      if (!row.subject_name || row.subject_id === row.actor_id) return say("commentDeleted", { who });
      return row.subject_id === viewerId ? say("commentDeletedYours", { who }) : say("commentDeletedOf", { who, name: own(row.subject_name) });
    }
    case "kind_changed": return say(row.next === "note" ? "madeNote" : "madeTodo", { who });
    case "attached": return title ? say("attachedNamed", { who, title }) : say("attached", { who });
    case "assigned":
      return row.subject_id === row.actor_id ? say("tookThis", { who }) : say("gaveThis", { who, target });
    case "unassigned":
      return row.subject_id === row.actor_id ? say("droppedThis", { who }) : say("tookOff", { who, target });
    default: return say(row.kind, { who, title: title ?? "" });
  }
}

/** The before and after text, for the kinds that have one worth showing. */
export function changedText(row: ActivityRow, t: Translate): { previous: string; next: string } | null {
  // A comment edit has no text once the comment has been deleted.
  if (row.kind === "comment_edited") return row.previous !== null && row.next !== null ? { previous: row.previous, next: row.next } : null;
  if (row.kind !== "renamed" && row.kind !== "description") return null;
  return { previous: row.previous ?? t("empty"), next: row.next ?? t("empty") };
}

/** Whether people who join would be able to read text that has since been changed. */
export function hasEarlierText(rows: Pick<ActivityRow, "kind" | "previous">[]) {
  return rows.some((r) => r.kind === "renamed" || r.kind === "description" || (r.kind === "comment_edited" && r.previous !== null));
}

/** What the inviter is told before letting someone in. */
export function sharingWarning(earlierText: boolean, t: Translate) {
  return earlierText ? t("warning") + t("warningEarlier") : t("warning");
}
