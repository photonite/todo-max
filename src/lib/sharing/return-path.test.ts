import { expect, test } from "vitest";
import { safeReturnPath } from "./return-path";
import { newToken } from "./token";

test("honors a share path with a real token", () => {
  const path = `/s/${newToken()}`;
  expect(safeReturnPath(path)).toBe(path);
});

test.each([
  undefined, "", "/", "/login", "/s/", "/s/short", "https://evil.test", "//evil.test",
  `https://evil.test/s/${"a".repeat(43)}`, `//evil.test/s/${"a".repeat(43)}`,
  `/s/${"a".repeat(43)}/../..`, `/s/${"a".repeat(43)}?next=//evil.test`, `/s/${"a".repeat(43)}\n`, "/s/%2F%2Fevil.test",
])("falls back to / for %j", (value) => {
  expect(safeReturnPath(value)).toBe("/");
});
