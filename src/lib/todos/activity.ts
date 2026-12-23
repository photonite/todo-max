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
  invite_id: string | null;
};

export type ActivityInvitee = { invite_id: string; display_name: string; avatar_url: string | null };

export const ACTIVITY_COLUMNS =
  "id, kind, actor_id, actor_name, subject_id, subject_name, invite_id, previous, next, created_at";

/** The tag dates are written with: day first in English, as the activity has always been. */
export const dayTag = (locale: string) => (locale === "en" ? "en-GB" : intlTag(locale));

export function activityName(name: string | null | undefined): string | undefined {
  return name && !/[^\s@]+@[^\s@]+/.test(name) ? name : undefined;
}

function day(date: string | null, tag: string) {
  if (!date) return "";
  // A file for use elsewhere writes dates the same in every language.
  if (tag === "iso") return date;
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(tag, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** The localized message and its values, from the point of view of `viewerId`. */
export function activityMessage(row: ActivityRow, viewerId: string, t: Translate, tag = "en-GB", isolate = false, invitee?: string) {
  // Names and titles are written in any script: isolated, they cannot pull the words around them out of order.
  const own = (text: string) => (isolate ? `\u2068${text}\u2069` : text);
  // Some languages say "you created" differently from "Ana created": the messages can choose on this.
  const self = row.actor_id === viewerId ? "yes" : "no";
  const say = (key: string, values: Record<string, string | number> = {}): { key: string; values: Record<string, string | number> } => ({ key, values: { ...values, self } });
  const actor = activityName(row.actor_name);
  const subject = activityName(row.subject_name);
  const inviteeName = activityName(invitee);
  const who = row.actor_id === viewerId ? t("You") : actor ? own(actor) : t("Someone");
  const name = inviteeName ? own(inviteeName) : undefined;
  const target = row.subject_id === viewerId ? t("you") : subject ? own(subject) : t("someone");
  const title = row.next ? own(row.next) : row.next;
  switch (row.kind) {
    case "due_date":
      if (!row.next) return say("dueRemoved", { who });
      return say(row.previous ? "dueChanged" : "dueSet", { who, date: day(row.next, tag) });
    case "removed": return say("removed", { who, target });
    case "invited": return say("invited", { who, email: name ?? t("someone") });
    case "withdrew": return name ? say("withdrewEmail", { who, email: name }) : say("withdrew", { who });
    case "declined": return name ? say("declinedEmail", { email: name }) : say("declined");
    case "comment_deleted": {
      if (!subject || row.subject_id === row.actor_id) return say("commentDeleted", { who });
      return row.subject_id === viewerId ? say("commentDeletedYours", { who }) : say("commentDeletedOf", { who, name: own(subject) });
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

export function sentence(row: ActivityRow, viewerId: string, t: Translate, tag = "en-GB", isolate = false, invitee?: string): string {
  const { key, values } = activityMessage(row, viewerId, t, tag, isolate, invitee);
  return t(key, values);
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
