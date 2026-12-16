import { existsSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { INK_EMOJI, inkPieces } from "./emoji";

describe("inkPieces", () => {
  test("there are 48, each with its drawing", () => {
    expect(INK_EMOJI).toHaveLength(48);
    for (const [, code] of INK_EMOJI) expect(existsSync(`public/emoji/${code}.svg`), code).toBe(true);
  });
  test("an emoji among text", () => {
    expect(inkPieces("pack for ✈️ today")).toEqual([{ text: "pack for " }, { text: "✈️", code: "2708" }, { text: " today" }]);
  });
  test.each([["❤️", "2764"], ["❤", "2764"], ["✈", "2708"], ["🍕️", "1F355"]])("%s matches with or without the variation selector", (text, code) => {
    expect(inkPieces(text)).toEqual([{ text, code }]);
  });
  test.each(["🦖", "👍🏽", "👩‍🚒", "café", "plain"])("%s is left to the device", (text) => {
    expect(inkPieces(text)).toEqual([{ text }]);
  });
  test("nothing is lost or changed", () => {
    const text = "🎉🎉 found it 🦖\n👍";
    expect(inkPieces(text).map((p) => p.text).join("")).toBe(text);
  });
  test("empty", () => {
    expect(inkPieces("")).toEqual([]);
  });
});
