import { describeNotification, type Notification } from "./copy";

type Input = Pick<Notification, "kind" | "actor_name" | "todo_title">;

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Only the actor, the event and the title go into an email: never the description. */
export function renderEmail(n: Input, appUrl: string) {
  const line = describeNotification(n);
  return {
    subject: line.replace(/[\r\n]+/g, " "),
    text: `${line}\n\nOpen todo-max: ${appUrl}\n`,
    html: `<p>${escapeHtml(line)}</p><p><a href="${escapeHtml(appUrl)}">Open todo-max</a></p>`,
  };
}
