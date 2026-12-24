import { expect, test } from "vitest";
import { openMojiUrl } from "./openmoji";

test("an emoji the Papelito set draws comes from the app's own files", () => {
  expect(openMojiUrl("1F389")).toBe("/emoji/1F389.svg?v=papelito-1");
});

test("an emoji the set does not draw still comes from OpenMoji", () => {
  expect(openMojiUrl("1F1E6")).toBe("/openmoji/1F1E6.svg?v=17-color");
});

test("a flag is drawn by the app's own set", () => {
  expect(openMojiUrl("1F1E6-1F1F7")).toBe("/emoji/1F1E6-1F1F7.svg?v=papelito-1");
});
