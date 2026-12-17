export type ActivityKind =
  | "created" | "renamed" | "due_date" | "description"
  | "started" | "done" | "reopened" | "undone"
  | "accepted" | "joined" | "left" | "removed"
  | "invited" | "withdrew" | "declined"
  | "link_on" | "link_replaced" | "link_off"
  | "comment_edited" | "comment_deleted"
  | "subtask_added" | "subtask_done" | "subtask_reopened" | "subtask_deleted"
  | "assigned" | "unassigned"
  | "attached" | "detached";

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

function day(date: string | null) {
  if (!date) return "";
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** One entry as a sentence, from the point of view of `viewerId`. */
export function sentence(row: ActivityRow, viewerId: string): string {
  const who = row.actor_id === viewerId ? "You" : (row.actor_name ?? "Someone");
  const email = row.todo_invites?.invited_email;
  switch (row.kind) {
    case "created": return `${who} created this`;
    case "renamed": return `${who} renamed this`;
    case "due_date":
      if (!row.next) return `${who} removed the due date`;
      return `${who} ${row.previous ? "changed" : "set"} the due date to ${day(row.next)}`;
    case "description": return `${who} edited the description`;
    case "started": return `${who} started this`;
    case "done": return `${who} marked this done`;
    case "reopened": return `${who} reopened this`;
    case "undone": return `${who} undid marking this done`;
    case "accepted": return `${who} accepted the invite`;
    case "joined": return `${who} joined with the link`;
    case "left": return `${who} left`;
    case "removed": return `${who} removed ${row.subject_id === viewerId ? "you" : (row.subject_name ?? "someone")}`;
    case "invited": return `${who} invited ${email ?? "someone"}`;
    case "withdrew": return email ? `${who} withdrew the invite to ${email}` : `${who} withdrew an invite`;
    case "declined": return email ? `The invite to ${email} was declined` : "An invite was declined";
    case "link_on": return `${who} turned on the invite link`;
    case "link_replaced": return `${who} replaced the invite link`;
    case "link_off": return `${who} turned off the invite link`;
    case "comment_edited": return `${who} edited a comment`;
    case "comment_deleted": {
      if (!row.subject_name || row.subject_id === row.actor_id) return `${who} deleted a comment`;
      return `${who} deleted ${row.subject_id === viewerId ? "your" : `${row.subject_name}’s`} comment`;
    }
    // A subtask's title at the time is kept in `next`.
    case "subtask_added": return `${who} added “${row.next}”`;
    case "subtask_done": return `${who} finished “${row.next}”`;
    case "subtask_reopened": return `${who} reopened “${row.next}”`;
    case "subtask_deleted": return `${who} deleted “${row.next}”`;
    // The name is cleared once the attachment is removed.
    case "attached": return row.next ? `${who} attached “${row.next}”` : `${who} attached a file`;
    case "detached": return `${who} removed an attachment`;
    case "assigned":
      if (row.subject_id === row.actor_id) return `${who} took this`;
      return `${who} gave this to ${row.subject_id === viewerId ? "you" : (row.subject_name ?? "someone")}`;
    case "unassigned":
      if (row.subject_id === row.actor_id) return `${who} dropped this`;
      return `${who} took this off ${row.subject_id === viewerId ? "you" : (row.subject_name ?? "someone")}`;
  }
}

/** The before and after text, for the kinds that have one worth showing. */
export function changedText(row: ActivityRow): { previous: string; next: string } | null {
  // A comment edit has no text once the comment has been deleted.
  if (row.kind === "comment_edited") return row.previous !== null && row.next !== null ? { previous: row.previous, next: row.next } : null;
  if (row.kind !== "renamed" && row.kind !== "description") return null;
  return { previous: row.previous ?? "(empty)", next: row.next ?? "(empty)" };
}

/** Whether people who join would be able to read text that has since been changed. */
export function hasEarlierText(rows: Pick<ActivityRow, "kind" | "previous">[]) {
  return rows.some((r) => r.kind === "renamed" || r.kind === "description" || (r.kind === "comment_edited" && r.previous !== null));
}

/** What the inviter is told before letting someone in. */
export function sharingWarning(earlierText: boolean) {
  const base = "People you invite will see who is on this, what has been said so far, and everything under it, including subtasks added later.";
  return earlierText ? `${base} That includes past edits and deleted text.` : base;
}
