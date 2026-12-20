import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import type { Operation } from "@/lib/form-operations/operation-owner";
import { translatorFor } from "@/i18n/translate";

const mocks = vi.hoisted(() => ({
  operations: [] as Operation[],
  discard: vi.fn(),
  locale: "en" as "en" | "es" | "ar",
  loading: false,
}));

vi.mock("next-intl", async (importOriginal) => ({
  ...await importOriginal<typeof import("next-intl")>(),
  useTranslations: () => translatorFor(mocks.locale, "formOperations"),
  useLocale: () => mocks.locale,
}));
vi.mock("./fetch-activity", () => ({
  useTracked: () => ({ loading: mocks.loading }),
  useTrackedRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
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
  mocks.loading = false;
});

test("keeps an empty live region without displaying a status panel", () => {
  const html = renderToStaticMarkup(<OperationStatus />);
  expect(html).toContain('aria-live="polite"');
  expect(html).not.toContain("<aside");
  expect(html).not.toContain("save-chip");
});

test("shows nothing for a save that has not been pending for 400ms", () => {
  mocks.operations = [{ id: 1, scope: "note", label: "Note", status: "pending" }];
  expect(renderToStaticMarkup(<OperationStatus />)).not.toContain("save-chip");
});

test("lists failed and uncertain work under a warning chip, and drops settled work", () => {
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
  expect(html).toContain('data-state="attention"');
  expect(html).toContain("2 saves need attention");
  expect(html).toContain("Board");
  expect(html).toContain("Not allowed");
  expect(html).toContain("Outcome unknown. Check before trying again.");
  expect(html).not.toContain("Comment");
  expect(html).toContain('aria-label="Discard draft for Board"');
  const buttons = elements(tree).filter((node) => node.type === "button");
  buttons.find((button) => button.props.children === "Discard draft")?.props.onClick?.();
  expect(mocks.discard.mock.calls).toEqual([[2]]);
});

test.each([
  ["es", "necesita atención", "Resultado desconocido"],
  ["ar", "يحتاج إلى انتباه", "النتيجة غير معروفة"],
] as const)("localizes warnings and uncertain outcomes in %s and keeps the chip on the left", (locale, pending, unknown) => {
  mocks.locale = locale;
  mocks.operations = [
    { id: 1, scope: "one", label: "One", status: "pending" },
    { id: 2, scope: "two", label: "Two", status: "unknown" },
  ];
  const html = renderToStaticMarkup(<OperationStatus />);
  expect(html).toContain(pending);
  expect(html).toContain(unknown);
  expect(html).toContain(`dir="${locale === "ar" ? "rtl" : "ltr"}"`);
  expect(html).toContain("left-4");
  expect(html).not.toContain("end-4");
});

test("shows a loading note while a slow fetch runs, with no saves or failures", () => {
  mocks.loading = true;
  const html = renderToStaticMarkup(<OperationStatus />);
  expect(html).toContain('data-testid="load-chip"');
  expect(html).not.toContain("save-chip");
  expect(html).toContain('aria-label="Loading"');
});

test("keeps the saving note and the loading note side by side", () => {
  mocks.loading = true;
  mocks.operations = [{ id: 2, scope: "note", label: "Note", status: "failed", error: "No" }];
  const html = renderToStaticMarkup(<OperationStatus />);
  expect(html).toContain('data-state="attention"');
  expect(html).toContain('data-testid="load-chip"');
});
