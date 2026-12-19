import { describe, expect, it } from "vitest";
import { fitSize, words } from "./fit-title";

describe("words", () => {
  it("splits on spaces and hyphens, where a line can break", () => {
    expect(words("Pack the well-known tent")).toEqual(["Pack", "the", "well", "known", "tent"]);
  });
  it("has none for an empty title", () => {
    expect(words("  ")).toEqual([]);
  });
});

describe("fitSize", () => {
  it("keeps the size while the longest word fits", () => {
    expect(fitSize(90, 104, 20)).toBe(20);
  });
  it("shrinks just enough for the word to fit", () => {
    expect(fitSize(130, 104, 20)).toBeCloseTo(16, 5);
  });
  it("stops at the floor for a word that is far too long", () => {
    expect(fitSize(600, 104, 20)).toBe(14);
  });
  it("never grows a title that is already under the floor", () => {
    expect(fitSize(600, 104, 12)).toBe(12);
  });
  it("leaves the size alone when there is no width to measure", () => {
    expect(fitSize(130, 0, 20)).toBe(20);
  });
});
