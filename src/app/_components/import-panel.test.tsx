import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string, values?: Record<string, unknown>) => (values ? `${key}:${JSON.stringify(values)}` : key) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { ImportChoices, type Step } from "./import-panel";

const render = (state: Step) => renderToStaticMarkup(<ImportChoices state={state} onChoose={() => {}} onConfirm={() => {}} onCancel={() => {}} />);
const summary = { cards: 12, subcards: 3, boards: 1, leftOut: ["comments", "people"] as ("comments" | "people")[] };

test("before a file is chosen it says what to choose and offers to choose", () => {
  const html = render({ step: "choose" });
  expect(html).toContain("hint");
  expect(html).toContain('data-testid="import-choose"');
  expect(html).not.toContain("import-confirm");
});

test("while it checks or imports it says so and offers nothing to press", () => {
  for (const [step, word] of [["checking", "checking"], ["working", "working"]] as const) {
    const html = render({ step });
    expect(html).toContain('role="status"');
    expect(html).toContain(word);
    expect(html).not.toContain("<button");
  }
});

test("the preview counts the board, cards and sub-cards, names what is left out, and asks to confirm or cancel", () => {
  const html = render({ step: "preview", summary });
  expect(html).toContain("cards:{&quot;count&quot;:12}");
  expect(html).toContain("boards:");
  expect(html).toContain("subcards:");
  expect(html).toContain("leftOutComments, leftOutPeople");
  expect(html).not.toContain("leftOutActivity");
  expect(html).toContain('data-testid="import-confirm"');
  expect(html).toContain('data-testid="import-cancel"');
});

test("a preview with no board, no sub-cards and nothing left out leaves those lines out", () => {
  const html = render({ step: "preview", summary: { cards: 1, subcards: 0, boards: 0, leftOut: [] } });
  expect(html).not.toContain("boards:");
  expect(html).not.toContain("subcards:");
  expect(html).not.toContain("import-left-out");
});

test("each problem is said in its own words, names the card, and offers to choose another file", () => {
  const said = (problem: Parameters<typeof render>[0] & { step: "problem" }) => render(problem);
  expect(said({ step: "problem", problem: { key: "newerVersion" } })).toContain("newerVersion");
  expect(said({ step: "problem", problem: { key: "invalid", card: "trip" } })).toContain("invalid:");
  expect(said({ step: "problem", problem: { key: "invalid", card: "trip" } })).toContain("trip");
  expect(said({ step: "problem", problem: { key: "invalid" } })).toContain("invalidFile");
  expect(said({ step: "problem", problem: { key: "failed", incomplete: true } })).toContain("failedIncomplete");
  const html = said({ step: "problem", problem: { key: "tooManyBoards" } });
  expect(html).toContain('role="alert"');
  expect(html).toContain("tooManyBoards");
  expect(html).toContain('data-testid="import-choose"');
});
