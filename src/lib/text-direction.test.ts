import { expect, test } from "vitest";
import { textDirection } from "./text-direction";

test("reads by the first letter", () => {
  expect(textDirection("اشترِ الخبز", "ltr")).toBe("rtl");
  expect(textDirection("Buy bread", "rtl")).toBe("ltr");
  expect(textDirection("12:30 — اشترِ", "ltr")).toBe("rtl");
});
test("text with no letters follows the fallback", () => {
  expect(textDirection("123 !?", "rtl")).toBe("rtl");
  expect(textDirection("", "ltr")).toBe("ltr");
});
