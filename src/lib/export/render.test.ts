import { describe, expect, test } from "vitest";
import { translatorFor } from "@/i18n/translate";
import { exportFile } from "./filename";
import { renderJson } from "./json";
import { renderMarkdown, type MarkdownText } from "./markdown";
import { EXPORT_VERSION, type ExportCard, type ExportFile } from "./shape";

const card = (over: Partial<ExportCard> = {}): ExportCard => ({ id: "a", kind: "todo", title: "A", description: null, createdAt: "2026-01-01T00:00:00Z", cards: [], ...over });
const file = (cards: ExportCard[], over: Partial<ExportFile> = {}): ExportFile => ({ version: EXPORT_VERSION, exportedAt: "2026-12-22T10:00:00.000Z", scope: "board", cards, ...over });
const text = (locale: "en" | "es" | "ar" = "en"): MarkdownText => ({ t: translatorFor(locale, "export"), activity: translatorFor(locale, "activity"), tag: "en-GB", viewerId: "sam" });
const note = (title: string, over: Partial<ExportCard> = {}) => card({ title, kind: "note", ...over });

describe("renderJson", () => {
  const board = file([card({ id: "todo", status: "open", dueDate: "2026-12-24" }), note("N", { id: "note" })]);

  test("is the file itself, with its version", () => {
    const parsed = JSON.parse(renderJson(board));
    expect(parsed.version).toBe(1);
    expect(parsed.cards.map((c: ExportCard) => c.id)).toEqual(["todo", "note"]);
  });

  test("a todo carries status and due date and a note carries neither", () => {
    const [todo, n] = JSON.parse(renderJson(board)).cards;
    expect(todo).toMatchObject({ status: "open", dueDate: "2026-12-24" });
    expect(Object.keys(n)).not.toContain("status");
    expect(Object.keys(n)).not.toContain("dueDate");
  });

  test("activity that was not asked for is not in the text at all", () => {
    expect(renderJson(board)).not.toContain("activity");
    expect(renderJson(file([card({ activity: [] })]))).toContain('"activity": []');
  });
});

describe("renderMarkdown", () => {
  test("marks a done todo and an open todo, and leaves a note unmarked", () => {
    const md = renderMarkdown(file([card({ title: "Done one", status: "done" }), card({ title: "Open one", status: "open" }), note("A note")]), text());
    expect(md).toContain("- [x] Done one");
    expect(md).toContain("- [ ] Open one");
    expect(md).toMatch(/^- A note$/m);
  });

  test("says what it is, with its board and the day", () => {
    const md = renderMarkdown(file([card()], { board: { id: null, name: "Home", color: "blue", sort: "newest", surface: "dots", tint: "natural" } }), text());
    expect(md.startsWith("# Home\n\n_Exported 2026-12-22_\n")).toBe(true);
  });

  test("nests a subnote two levels under its card", () => {
    const md = renderMarkdown(file([card({ title: "Trip", status: "open", cards: [card({ title: "Flights", status: "open", cards: [note("Window seat")] })] })], { scope: "card" }), text());
    expect(md).toMatch(/^- \[ \] Trip$/m);
    expect(md).toMatch(/^ {2}- \[ \] Flights$/m);
    expect(md).toMatch(/^ {4}- Window seat$/m);
  });

  test("puts the description under its card, and the due date", () => {
    const md = renderMarkdown(file([card({ title: "Trip", status: "open", dueDate: "2026-12-24", description: "line one\nline two" })]), text());
    expect(md).toContain("  Due 2026-12-24");
    expect(md).toContain("  line one  \n  line two");
  });

  test("writes the chosen comments, activity, people and attachments under their card", () => {
    const md = renderMarkdown(file([card({
      title: "Trip", status: "open",
      people: { owner: { id: "sam", name: "Sam" }, members: [{ id: "lena", name: "Lena" }], inherited: [{ id: "ana", name: "Ana", via: "above" }, { id: "rob", name: "Rob", via: "board" }], assignees: [{ id: "lena", name: "Lena" }], invites: [{ email: "ana@example.com", declined: true, assigned: false }, { email: "jo@example.com", declined: false, assigned: true, inherited: true }] },
      attachments: [{ name: "Map", url: "https://example.com/map" }],
      comments: [{ author: "Lena", body: "see you there", at: "2026-02-01T09:00:00Z", editedAt: "2026-02-02T09:00:00Z" }],
      activity: [{ kind: "created", actor: "Sam", actorId: "sam", subject: null, subjectId: null, previous: null, next: "Trip", invitee: null, at: "2026-01-01T00:00:00Z" }],
    })]), text());
    expect(md).toContain("* Owner: Sam");
    expect(md).toContain("* Members: Lena");
    expect(md).toContain("* Also on it: Ana (from the card above), Rob (from the board)");
    expect(md).toContain("* Assigned to: Lena, jo@example.com");
    expect(md).toContain("* Invited: ana@example.com (declined), jo@example.com (from the card above)");
    expect(md).toContain("* [Map](<https://example.com/map>)");
    expect(md).toContain("* **Lena**, 2026-02-01 (edited): see you there");
    expect(md).toContain("* 2026-01-01: You created");
  });

  test("a detail that is not in the file is not in the text", () => {
    const md = renderMarkdown(file([card({ title: "Trip", status: "open" })]), text());
    for (const word of ["Comments", "Activity", "People", "Attachments"]) expect(md).not.toContain(word);
  });

  test("the labels it adds are in the person's language, and what people wrote is as written", () => {
    const md = renderMarkdown(file([card({ title: "Viaje", description: "hay que reservar", comments: [{ author: "Lena", body: "dale", at: "2026-02-01T09:00:00Z", editedAt: null }] })]), text("es"));
    expect(md).toContain("Exportado el 2026-12-22");
    expect(md).toContain("**Comentarios**");
    expect(md).toContain("hay que reservar");
  });

  test("an Arabic card keeps its direction", () => {
    const md = renderMarkdown(file([card({ title: "رحلة إلى روما", status: "open", description: "احجز الرحلة" })]), text("ar"));
    expect(md).toContain("⁧رحلة إلى روما⁩");
    expect(md).toContain("⁧احجز الرحلة⁩");
    expect(md).toContain("صُدِّر في 2026-12-22");
  });

  test("an attachment link cannot end early, and a name cannot turn into markup", () => {
    const md = renderMarkdown(file([card({
      attachments: [{ name: "a.pdf", url: "https://x/y (1).pdf" }],
      people: { owner: { id: "o", name: "*Owner*" }, members: [], inherited: [], assignees: [], invites: [] },
      comments: [{ author: "_Lena_", body: "hi", at: "2026-02-01T09:00:00Z", editedAt: null }],
    })]), text());
    expect(md).toContain("[a.pdf](<https://x/y%20(1).pdf>)");
    expect(md).toContain("* Owner: \\*Owner\\*");
    expect(md).toContain("* **\\_Lena\\_**, 2026-02-01: hi");
  });

  test("a title cannot turn into a rule, a heading or a list", () => {
    for (const [title, shown] of [["---", "\\---"], ["# Heading", "\\# Heading"], ["1. first", "1\\. first"], ["> quote", "\\> quote"]]) {
      expect(renderMarkdown(file([card({ title, kind: "note" })]), text())).toContain(`- ${shown}\n`);
    }
  });

  test("what a rename or an edit replaced is under its event, and a due date is the same in every language", () => {
    const md = renderMarkdown(file([card({ activity: [
      { kind: "renamed", actor: "Sam", actorId: "sam", subject: null, subjectId: null, previous: "Trip", next: "The trip", invitee: null, at: "2026-01-02T00:00:00Z" },
      { kind: "due_date", actor: "Sam", actorId: "sam", subject: null, subjectId: null, previous: null, next: "2026-12-24", invitee: null, at: "2026-01-03T00:00:00Z" },
    ] })]), { ...text("es"), tag: "iso" });
    expect(md).toContain("antes: Trip");
    expect(md).toMatch(/ahora: The trip/);
    expect(md).toContain("2026-12-24");
  });

  test("an invitation says who it was to, when the person may know", () => {
    const md = renderMarkdown(file([card({ activity: [{ kind: "invited", actor: "Sam", actorId: "sam", subject: null, subjectId: null, previous: null, next: null, invitee: "Ana", at: "2026-01-02T00:00:00Z" }] })]), text());
    expect(md).toContain("Ana");
    expect(md).not.toContain("someone");
  });

  test("a title cannot turn into markup", () => {
    expect(renderMarkdown(file([card({ title: "a *b* [c](d)" })]), text())).toContain("a \\*b\\* \\[c\\](d)");
  });
});

describe("exportFile", () => {
  test("a name of many emoji stays within what a device saves", () => {
    const { name } = exportFile("😀".repeat(80), "card", new Date("2026-12-22T00:00:00Z"), "json");
    expect(new TextEncoder().encode(name).length).toBeLessThanOrEqual(255);
    expect(name).toMatch(/-2026-12-22\.json$/);
  });

  const now = new Date("2026-12-22T10:00:00Z");

  test("names the file after the card, with no character a device refuses, and the date", () => {
    expect(exportFile("trip / Rome: ideas", "card", now, "json").name).toBe("trip Rome ideas-2026-12-22.json");
  });

  test("a title of nothing a device accepts falls back to a name in the person's language", () => {
    expect(exportFile('/:*?"<>|', "papelito", now, "md").name).toBe("papelito-2026-12-22.md");
    expect(exportFile("   ...  ", "card", now, "md").name).toBe("card-2026-12-22.md");
  });

  test("keeps Spanish and Arabic titles for browsers that read them, and a plain name for those that do not", () => {
    const es = exportFile("Viaje a Córdoba", "papelito", now, "json");
    expect(es.disposition).toContain(`filename="Viaje a C_rdoba-2026-12-22.json"`);
    expect(es.disposition).toContain("filename*=UTF-8''Viaje%20a%20C%C3%B3rdoba-2026-12-22.json");
    const ar = exportFile("رحلة إلى روما", "بطاقة", now, "md");
    expect(ar.name.startsWith("رحلة إلى روما-")).toBe(true);
    expect(decodeURIComponent(ar.disposition.split("UTF-8''")[1])).toBe(ar.name);
    expect(ar.disposition).not.toMatch(/[^\x20-\x7e]/);
  });

  test("cuts a very long title and quotes cannot break the header", () => {
    const long = exportFile("x".repeat(500), "card", now, "json");
    expect(long.name.length).toBeLessThan(100);
    expect(exportFile('say "hi"', "card", now, "json").disposition).not.toContain('"hi"');
  });
});

describe("renderMarkdown of everything", () => {
  test("each board is a heading with its cards, and Unsorted comes last, in the person's language", () => {
    const everything = file([card({ title: "Loose" })], {
      scope: "all", boards: [{ board: { id: null, name: "Focus", color: "yellow", sort: "newest", surface: "dots", tint: "natural" }, cards: [card({ title: "A" })] }, { board: { id: "b", name: "Work", color: "blue", sort: "newest", surface: "dots", tint: "natural" }, cards: [] }],
    });
    const out = renderMarkdown(everything, text());
    expect(out.indexOf("# Focus")).toBeLessThan(out.indexOf("# Work"));
    expect(out.indexOf("# Work")).toBeLessThan(out.indexOf("# Unsorted"));
    expect(out).toContain("- Loose");
    expect(renderMarkdown(everything, text("es"))).toContain("# Sin ordenar");
    expect(renderMarkdown({ ...everything, cards: [] }, text())).not.toContain("Unsorted");
  });
});
