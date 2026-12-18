import { expect, test } from "vitest";
import { safeReturnPath } from "./return-path";
import { newToken } from "./token";

test("honors a share path with a real token", () => {
  const path = `/s/${newToken()}`;
  expect(safeReturnPath(path)).toBe(path);
});

test("returns to a board invitation after sign-in", () => {
  const path = `/board-invite/${newToken()}`;
  expect(safeReturnPath(path)).toBe(path);
});

test.each([
  "/board-invite/", "/board-invite/short", `/board-invite/${"a".repeat(43)}/..`,
  `/board-invite/${"a".repeat(43)}?next=//evil.test`, `/board-invite/${"a".repeat(43)}\n`,
  `//evil.test/board-invite/${"a".repeat(43)}`, `https://evil.test/board-invite/${"a".repeat(43)}`,
])("rejects unsafe board invitation path %j", (value) => {
  expect(safeReturnPath(value)).toBe("/");
});

test.each([
  undefined, "", "/", "/login", "/s/", "/s/short", "https://evil.test", "//evil.test",
  `https://evil.test/s/${"a".repeat(43)}`, `//evil.test/s/${"a".repeat(43)}`,
  `/s/${"a".repeat(43)}/../..`, `/s/${"a".repeat(43)}?next=//evil.test`, `/s/${"a".repeat(43)}\n`, "/s/%2F%2Fevil.test",
])("falls back to / for %j", (value) => {
  expect(safeReturnPath(value)).toBe("/");
});

const id = "0b9f3c1e-5a57-4a43-9b1a-6f2f3f0c2d11";

test("honors a todo path", () => {
  expect(safeReturnPath(`/t/${id}`)).toBe(`/t/${id}`);
});

test.each([
  "/t/", "/t/123", `/t/${id}/..`, `/t/${id}?next=//evil.test`, `/t/${id}\n`, `//evil.test/t/${id}`, `https://evil.test/t/${id}`,
])("falls back to / for %j", (value) => {
  expect(safeReturnPath(value)).toBe("/");
});

const todoPath = "/t/0b7e6a52-1f7e-4a53-9a4b-6a1a5a2f9c11";
const sharePath = `/s/${"a".repeat(43)}`;

test.each([...["reopen", "start", "done", "reply", "share"].map((d) => `${todoPath}?do=${d}`), `${sharePath}?do=decline`])("keeps the step in %s", (path) => {
  expect(safeReturnPath(path)).toBe(path);
});

test.each([`${todoPath}?do=delete`, `${todoPath}?do=reopen&next=//evil.test`, `${sharePath}?do=accept`, `${sharePath}?do=decline#x`])("refuses %s", (path) => {
  expect(safeReturnPath(path)).toBe("/");
});
