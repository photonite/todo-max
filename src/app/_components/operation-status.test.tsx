import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import type { Operation } from "@/lib/form-operations/operation-owner";
import { translatorFor } from "@/i18n/translate";

const mocks = vi.hoisted(() => ({
  operations: [] as Operation[],
  discard: vi.fn(),
  locale: "en" as "en" | "es" | "ar",
}));

vi.mock("next-intl", async (importOriginal) => ({
  ...await importOriginal<typeof import("next-intl")>(),
  useTranslations: () => translatorFor(mocks.locale, "formOperations"),
  useLocale: () => mocks.locale,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("./operation-provider", () => ({
  useOperations: () => mocks.operations,
  useOperationOwner: () => ({ discard: mocks.discard }),
}));

import { OperationStatus } from "./operation-status";

type Props = { children?: ReactNode; onClick?: () => void };

function elements(node: ReactNode): ReactElement<Props>[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement<Props>(node)) return [];
  return [node, ...elements(node.props.children)];
}

beforeEach(() => {
  mocks.operations = [];
  mocks.discard.mockReset();
  mocks.locale = "en";
});

test("keeps an empty live region without displaying a status panel", () => {
  const html = renderToStaticMarkup(<OperationStatus />);
  expect(html).toContain('aria-live="polite"');
  expect(html).not.toContain("<aside");
});

test("shows independent outcomes and only allows settled work to be dismissed", () => {
  mocks.operations = [
    { id: 1, scope: "note", label: "Note", status: "pending" },
    { id: 2, scope: "board", label: "Board", status: "failed", error: "Not allowed", snapshot: { name: "Draft" } },
    { id: 3, scope: "invite", label: "Invitation", status: "unknown" },
    { id: 4, scope: "comment", label: "Comment", status: "succeeded" },
  ];
  let tree: ReactNode;
  function Capture() {
    tree = OperationStatus();
    return tree;
  }
  const html = renderToStaticMarkup(<Capture />);
  expect(html).toContain("Note");
  expect(html).toContain("Saving");
  expect(html).toContain("Board");
  expect(html).toContain("Not allowed");
  expect(html).toContain("Needs attention");
  expect(html).toContain("<details open=");
  expect(html).toContain("Outcome unknown. Check before trying again.");
  expect(html).toContain("Comment");
  expect(html).toContain("Saved");
  expect(html).toContain('aria-label="Discard draft for Board"');
  expect(html).toContain('aria-label="Dismiss Comment"');
  const buttons = elements(tree).filter((node) => node.type === "button");
  expect(buttons.map((button) => button.props.children)).toEqual(["Discard draft", "Dismiss"]);
  buttons[0].props.onClick?.();
  buttons[1].props.onClick?.();
  expect(mocks.discard.mock.calls).toEqual([[2], [4]]);
});

test.each([
  ["es", "Guardando", "Resultado desconocido"],
  ["ar", "جارٍ الحفظ", "النتيجة غير معروفة"],
] as const)("localizes pending and uncertain outcomes in %s", (locale, pending, unknown) => {
  mocks.locale = locale;
  mocks.operations = [
    { id: 1, scope: "one", label: "One", status: "pending" },
    { id: 2, scope: "two", label: "Two", status: "unknown" },
  ];
  const html = renderToStaticMarkup(<OperationStatus />);
  expect(html).toContain(pending);
  expect(html).toContain(unknown);
  expect(html).toContain(`dir="${locale === "ar" ? "rtl" : "ltr"}"`);
});
