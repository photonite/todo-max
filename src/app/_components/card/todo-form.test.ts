import { expect, test, vi } from "vitest";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key, useLocale: () => "en" }));

import { submitModeOf } from "./todo-form";

const button = (mode?: string) => ({ dataset: mode ? { mode } : {} });

test("the primary button, and Enter in a field, which presses it, stick the card and stay", () => {
  expect(submitModeOf(button("stay"))).toBe("stay");
  expect(submitModeOf(button())).toBe("stay");
  expect(submitModeOf(null)).toBe("stay");
  expect(submitModeOf(undefined)).toBe("stay");
});

test("the other two buttons name their own mode", () => {
  expect(submitModeOf(button("again"))).toBe("again");
  expect(submitModeOf(button("open"))).toBe("open");
});

test("a mode it does not know is a stay", () => {
  expect(submitModeOf(button("elsewhere"))).toBe("stay");
});
