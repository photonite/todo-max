import { escapeHtml } from "@/lib/mail";
import { describeNotification, type Notification } from "./copy";

type Input = Pick<Notification, "kind" | "actor_name" | "todo_title"> & Partial<Pick<Notification, "comment_count" | "actor_names">> & { todo_id: string };

/** Only the actor, the event and the title go into an email: never the description or a comment's text. */
export function renderEmail(n: Input, appUrl: string) {
  const line = describeNotification(n);
  const url = `${appUrl.replace(/\/+$/, "")}/t/${n.todo_id}`;
  return {
    subject: line.replace(/[\r\n]+/g, " "),
    text: `${line}\n\nOpen the todo: ${url}\n`,
    html: `<p>${escapeHtml(line)}</p><p><a href="${escapeHtml(url)}">Open the todo</a></p>`,
  };
}
