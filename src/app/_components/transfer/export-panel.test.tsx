import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { DEFAULT_CHOICES } from "../../../lib/export/client";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

import { detailsFor, ExportChoices } from "./export-panel";

const render = (over: Partial<Parameters<typeof ExportChoices>[0]> = {}) =>
  renderToStaticMarkup(<ExportChoices scope="card" options={DEFAULT_CHOICES} onChange={() => {}} busy={false} problem={null} onExport={() => {}} {...over} />);

test("offers both formats and each detail that can be left out, with the choice that goes with the scope", () => {
  const card = render();
  for (const f of ["json", "markdown"]) expect(card).toContain(`export-format-${f}`);
  for (const d of ["comments", "activity", "people", "attachments", "arrangement", "subcards"]) expect(card).toContain(`export-detail-${d}`);
  expect(card.includes("export-detail-shared")).toBe(false);
  const board = render({ scope: "board" });
  expect(board).toContain("export-detail-shared");
  expect(board.includes("export-detail-subcards")).toBe(false);
});

test("arrangement is not offered for Markdown, as text cannot hold it", () => {
  expect(detailsFor("card", "markdown")).not.toContain("arrangement");
  expect(detailsFor("board", "json")).toContain("arrangement");
  expect(render({ options: { ...DEFAULT_CHOICES, format: "markdown" } }).includes("export-detail-arrangement")).toBe(false);
});

test("shows what is chosen: the format that is on and the details that are checked", () => {
  const html = render({ options: { ...DEFAULT_CHOICES, format: "markdown", comments: false } });
  expect(html).toMatch(/aria-checked="true"[^>]*data-testid="export-format-markdown"/);
  expect(html).toMatch(/data-testid="export-detail-comments"/);
  expect(html.match(/<input[^>]*data-testid="export-detail-comments"[^>]*>/)?.[0]).not.toContain("checked");
  expect(html.match(/<input[^>]*data-testid="export-detail-activity"[^>]*>/)?.[0]).toContain("checked");
});

test("says it is working, and is not pressable meanwhile", () => {
  const html = render({ busy: true });
  expect(html).toContain("export-working");
  expect(html.match(/<button[^>]*data-testid="export-go"[^>]*>/)?.[0]).toContain('disabled=""');
  expect(render().includes("export-working")).toBe(false);
});

test("says what went wrong and leaves the button to try again", () => {
  for (const [problem, message] of [["failed", "failed"], ["tooLarge", "tooLarge"], ["gone", "gone"]] as const) {
    const html = render({ problem });
    expect(html).toContain("export-problem");
    expect(html).toContain(message);
    expect(html.match(/<button[^>]*data-testid="export-go"[^>]*>/)?.[0]).not.toContain('disabled=""');
  }
  expect(render().includes("export-problem")).toBe(false);
});

test("the button has its meaning in a label and a tooltip, not in words", () => {
  const html = render();
  expect(html).toMatch(/<button[^>]*aria-label="label"[^>]*data-tooltip="label"[^>]*data-testid="export-go"/);
});

import { BoardExport } from "./export-panel";

test("a board has an export control, and Unsorted has none", () => {
  expect(renderToStaticMarkup(<BoardExport board="b1" panel="p" />)).toContain("export-board-button");
  expect(renderToStaticMarkup(<BoardExport board={null} panel="p" />)).toContain("export-board-button");
  expect(renderToStaticMarkup(<BoardExport board="unsorted" unsorted panel="p" />)).toBe("");
});

test("it reads right to left in a right-to-left language, by using only logical sides", () => {
  const html = renderToStaticMarkup(<BoardExport board="b1" panel="p" />);
  expect(html).not.toMatch(/\b(?:ml|mr|pl|pr|left|right)-/);
});
