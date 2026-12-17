import { renderLayout, userText, type Action, type EmailContent } from "@/lib/email/layout";
import { formatDueDate } from "@/lib/todos/order";
import { describeNotification, type Notification } from "./copy";
import { intlTag, translatorFor } from "@/i18n/translate";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/locales";

/** What the todo looks like when the email is sent. */
export type EmailDetails = {
  color?: string;
  status?: string;
  description?: string | null;
  due_date?: string | null;
  parent?: { id: string; title: string } | null;
  subtasks?: { title: string; done: boolean }[];
  subtask_count?: number;
  comments?: { author: string; body: string }[];
};

type Input = Pick<Notification, "kind" | "actor_name" | "todo_title"> &
  Partial<Pick<Notification, "comment_count" | "actor_names">> & { todo_id: string; details?: EmailDetails | null };

export function renderEmail(n: Input, appUrl: string, locale: Locale = DEFAULT_LOCALE) {
  const t = translatorFor(locale, "email");
  const notice = translatorFor(locale, "notifications");
  const base = appUrl.replace(/\/+$/, "");
  const open = (label: string, id = n.todo_id, step?: string): Action => ({ label, url: `${base}/t/${id}${step ? `?do=${step}` : ""}` });
  const d = n.details ?? {};
  const actor = userText(n.actor_name, 80);

  let headline = describeNotification({ ...n, actor_name: actor, actor_names: n.actor_names?.map((a) => userText(a, 80)), todo_title: userText(n.todo_title, 120) }, notice);
  let main = open(t("openTodo"));
  let secondary: Action | undefined;
  let picture: EmailContent["picture"];
  switch (n.kind) {
    case "assigned":
      headline = t("gaveOne", { actor });
      picture = "pin";
      main = open(t("takeLook"));
      if (d.status !== "in_progress" && d.status !== "done") secondary = open(t("startIt"), n.todo_id, "start");
      break;
    case "done_by_recipient":
    case "done_by_owner":
      picture = "tick";
      if (d.parent) main = open(t("seeLeft"), d.parent.id);
      else {
        main = open(t("takeLook"));
        secondary = open(t("reopen"), n.todo_id, "reopen");
      }
      break;
    case "reopened_by_owner":
      secondary = open(t("markDone"), n.todo_id, "done");
      break;
    case "commented":
      main = open(t("reply"), n.todo_id, "reply");
      break;
    case "invite_declined":
      main = open(t("inviteElse"), n.todo_id, "share");
      break;
  }

  const subtasks = (d.subtasks ?? []).map((s) => ({ title: userText(s.title, 120), done: s.done }));
  const rendered = renderLayout({
    headline,
    picture,
    note: {
      color: d.color,
      title: userText(n.todo_title, 120),
      done: d.status === "done",
      meta: [
        ...(d.parent ? [t("partOf", { title: userText(d.parent.title, 120) })] : []),
        ...(d.due_date ? [t("due", { date: formatDueDate(d.due_date, intlTag(locale)) })] : []),
      ],
      description: d.description ? userText(d.description, 400) : undefined,
      subtasks,
      moreSubtasks: Math.max(0, (d.subtask_count ?? 0) - subtasks.length),
      moreText: t("more", { count: Math.max(0, (d.subtask_count ?? 0) - subtasks.length) }),
      comments: (d.comments ?? []).map((c) => ({ author: userText(c.author, 80), body: userText(c.body, 280) })),
    },
    main,
    secondary,
    footer: t("footer"),
    locale,
  });
  return { subject: describeNotification(n, notice).replace(/[\r\n]+/g, " "), ...rendered };
}
