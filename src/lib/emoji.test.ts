import { existsSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { INK_EMOJI, inkPieces } from "./emoji";

describe("inkPieces", () => {
  test("picker choices have distinct colored drawings", () => {
    expect(new Set(INK_EMOJI.map(([, code]) => code)).size).toBe(INK_EMOJI.length);
    for (const [, code] of INK_EMOJI) expect(existsSync(`node_modules/openmoji/color/svg/${code}.svg`), code).toBe(true);
    // Every emoji the picker offers is drawn by the app's own set.
    for (const [, code] of INK_EMOJI) expect(existsSync(`public/emoji/${code}.svg`), code).toBe(true);
  });
  test("an emoji among text", () => {
    expect(inkPieces("pack for ✈️ today")).toEqual([{ text: "pack for " }, { text: "✈️", code: "2708" }, { text: " today" }]);
  });
  test.each([["❤️", "2764"], ["❤", "2764"], ["✈", "2708"], ["🍕️", "1F355"]])("%s matches with or without the variation selector", (text, code) => {
    expect(inkPieces(text)).toEqual([{ text, code }]);
  });
  test.each([["🦖", "1F996"], ["👍🏽", "1F44D-1F3FD"], ["👩‍🚒", "1F469-200D-1F692"], ["1️⃣", "0031-FE0F-20E3"], ["🏳️‍🌈", "1F3F3-FE0F-200D-1F308"]])("%s uses its full OpenMoji drawing", (text, code) => {
    expect(inkPieces(text)).toEqual([{ text, code }]);
  });
  test.each(["café", "plain", "1 - 2"])("%s stays as text", (text) => {
    expect(inkPieces(text)).toEqual([{ text }]);
  });
  test("an unsupported emoji sequence retains device rendering", () => {
    expect(inkPieces("🦄‍🦄")).toEqual([{ text: "🦄‍🦄" }]);
  });
  test("nothing is lost or changed", () => {
    const text = "🎉🎉 found it 🦖\n👍";
    expect(inkPieces(text).map((p) => p.text).join("")).toBe(text);
  });
  test("empty", () => {
    expect(inkPieces("")).toEqual([]);
  });
});
