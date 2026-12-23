import { sentence, type ActivityRow } from "@/lib/todos/activity";
import type { Translate } from "@/i18n/translate";
import { textDirection } from "@/lib/text-direction";
import type { ExportCard, ExportFile } from "./shape";

/** Everything the app itself writes into a Markdown file, in the person's language. */
export type MarkdownText = { t: Translate; activity: Translate; tag: string; viewerId: string };

// Text people wrote reads the way it was written: an isolate keeps right-to-left text from being pulled around by what is beside it.
const isolate = (text: string) => (textDirection(text, "ltr") === "rtl" ? `\u2067${text}\u2069` : text);
const lines = (text: string) => text.split(/\r\n|\r|\n/).map(isolate);
const day = (iso: string) => iso.slice(0, 10);
// The title is the one text written into markup, so what would turn into markup is escaped.
const escape = (text: string) => text.replace(/[\\`*_[\]<>]/g, "\\$&");

function card(c: ExportCard, depth: number, x: MarkdownText): string[] {
  const pad = "  ".repeat(depth);
  const mark = c.status === undefined ? "" : c.status === "done" ? "[x] " : "[ ] ";
  const out = [`${pad}- ${mark}${isolate(escape(c.title))}`];
  // Each part is its own paragraph inside the item; the parts of a card are listed with * so they do not read as the cards inside it.
  const part = (...body: string[]) => out.push("", ...body.map((l) => `${pad}  ${l}`));
  if (c.dueDate) part(x.t("due", { date: c.dueDate }));
  if (c.description) part(lines(c.description).join("  \n" + `${pad}  `));
  if (c.people) {
    const names = (list: { name: string }[]) => list.map((p) => isolate(escape(p.name))).join(", ");
    part(`**${x.t("people")}**`, "",
      `* ${x.t("owner")}: ${isolate(escape(c.people.owner.name))}`,
      ...(c.people.members.length ? [`* ${x.t("members")}: ${names(c.people.members)}`] : []),
      ...(c.people.assignees.length ? [`* ${x.t("assigned")}: ${names(c.people.assignees)}`] : []),
      ...(c.people.invites.length ? [`* ${x.t("invited")}: ${c.people.invites.map((i) => (i.declined ? x.t("declined", { email: i.email }) : i.email)).join(", ")}`] : []));
  }
  if (c.attachments?.length) part(`**${x.t("attachments")}**`, "", ...c.attachments.map((a) => `* [${escape(a.name)}](<${a.url.replace(/[<>\s]/g, encodeURIComponent)}>)`));
  if (c.comments?.length) {
    part(`**${x.t("comments")}**`, "", ...c.comments.map((m) => {
      const [first, ...rest] = lines(m.body);
      const edited = m.editedAt ? ` (${x.t("edited")})` : "";
      return [`* **${isolate(escape(m.author))}**, ${day(m.at)}${edited}: ${first}`, ...rest.map((l) => `  ${l}`)].join("  \n" + `${pad}  `);
    }));
  }
  if (c.activity?.length) {
    part(`**${x.t("activity")}**`, "", ...c.activity.map((a) => {
      const row: ActivityRow = { id: 0, kind: a.kind as ActivityRow["kind"], actor_id: a.actorId, actor_name: a.actor, subject_id: a.subjectId, subject_name: a.subject, previous: a.previous, next: a.next, created_at: a.at, invite_id: null };
      return `* ${day(a.at)}: ${sentence(row, x.viewerId, x.activity, x.tag, true)}`;
    }));
  }
  if (c.cards.length) out.push("", ...c.cards.flatMap((child) => card(child, depth + 1, x)));
  return out;
}

export function renderMarkdown(file: ExportFile, x: MarkdownText): string {
  const head = file.board ? [`# ${isolate(escape(file.board.name))}`, ""] : [];
  return [...head, `_${x.t("exportedOn", { date: day(file.exportedAt) })}_`, "", ...file.cards.flatMap((c) => card(c, 0, x))].join("\n").replace(/\n{3,}/g, "\n\n") + "\n";
}
