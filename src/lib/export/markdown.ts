import { changedText, sentence, type ActivityRow } from "@/lib/todos/activity";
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
// A title is the start of a list item, so a leading marker (---, # , 1. ) would make it a rule, a heading or a list instead.
const title = (text: string) => escape(text).replace(/^(\d+)([.)])/, "$1\\$2").replace(/^[#+\-=~|]/, "\\$&");

function card(c: ExportCard, depth: number, x: MarkdownText): string[] {
  const pad = "  ".repeat(depth);
  const mark = c.status === undefined ? "" : c.status === "done" ? "[x] " : "[ ] ";
  const out = [`${pad}- ${mark}${isolate(title(c.title))}`];
  // Each part is its own paragraph inside the item; the parts of a card are listed with * so they do not read as the cards inside it.
  const part = (...body: string[]) => out.push("", ...body.map((l) => `${pad}  ${l}`));
  if (c.dueDate) part(x.t("due", { date: c.dueDate }));
  if (c.description) part(lines(c.description).join("  \n" + `${pad}  `));
  if (c.people) {
    const names = (list: { name: string }[]) => list.map((p) => isolate(escape(p.name))).join(", ");
    // Assigned invitees are listed with the people assigned: the screen has them in one list.
    const assigned = [...c.people.assignees.map((p) => isolate(escape(p.name))), ...c.people.invites.filter((i) => i.assigned).map((i) => i.email)];
    part(`**${x.t("people")}**`, "",
      `* ${x.t("owner")}: ${isolate(escape(c.people.owner.name))}`,
      ...(c.people.members.length ? [`* ${x.t("members")}: ${names(c.people.members)}`] : []),
      ...(c.people.inherited.length ? [`* ${x.t("inherited")}: ${c.people.inherited.map((p) => `${isolate(escape(p.name))} (${x.t(p.via === "board" ? "fromBoard" : "fromAbove")})`).join(", ")}`] : []),
      ...(assigned.length ? [`* ${x.t("assigned")}: ${assigned.join(", ")}`] : []),
      ...(c.people.invites.length ? [`* ${x.t("invited")}: ${c.people.invites.map((i) => (i.declined ? x.t("declined", { email: i.email }) : i.email) + (i.inherited ? ` (${x.t("fromAbove")})` : "")).join(", ")}`] : []));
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
      // What was there before and after, where the screen shows it, in the same words and with deleted comments left out as there.
      const text = changedText(row, x.activity);
      const change = (label: string, value: string) => lines(value).map((l, i) => (i ? "  " : `  ${label}: `) + l);
      return [`* ${day(a.at)}: ${sentence(row, x.viewerId, x.activity, x.tag, true, a.invitee ?? undefined)}`, ...(text ? [...change(x.t("was"), text.previous), ...change(x.t("now"), text.next)] : [])].join("  \n" + `${pad}  `);
    }));
  }
  if (c.cards.length) out.push("", ...c.cards.flatMap((child) => card(child, depth + 1, x)));
  return out;
}

export function renderMarkdown(file: ExportFile, x: MarkdownText): string {
  if (file.boards) {
    const section = (name: string, cards: ExportCard[]) => [`# ${isolate(escape(name))}`, "", ...cards.flatMap((c) => card(c, 0, x)), ""];
    return [`_${x.t("exportedOn", { date: day(file.exportedAt) })}_`, "", ...file.boards.flatMap((b) => section(b.board.name, b.cards)), ...(file.cards.length ? section(x.t("unsorted"), file.cards) : [])].join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
  }
  const head = file.board ? [`# ${isolate(escape(file.board.name))}`, ""] : [];
  return [...head, `_${x.t("exportedOn", { date: day(file.exportedAt) })}_`, "", ...file.cards.flatMap((c) => card(c, 0, x))].join("\n").replace(/\n{3,}/g, "\n\n") + "\n";
}
