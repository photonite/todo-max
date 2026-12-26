import { existsSync, readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { FRAMES, STICKER_FRAMES, TAPE_FRAMES } from "../../../lib/todos/notes";
import { frameGroups } from "./frame";

const allStyles = () => readdirSync("src/app/styles").map((f) => readFileSync(`src/app/styles/${f}`, "utf8")).join("\n");

test("the picker offers every frame once", () => {
  const offered = frameGroups.flatMap((g) => g.frames).filter((f) => f !== null);
  expect([...offered].sort()).toEqual([...FRAMES].sort());
});

test("every sticker and tape that draws its own art has its drawing", () => {
  const css = allStyles();
  for (const frame of [...STICKER_FRAMES, ...TAPE_FRAMES].filter((f) => f !== "washi" && f !== "corners")) {
    const file = css.match(new RegExp(`\\[data-frame="${frame}"\\] \\{\\s*--top: url\\(([^)]+)\\)`))?.[1];
    expect(file, frame).toBeTruthy();
    expect(existsSync(`public${file}`), frame).toBe(true);
  }
});

test("the second stickers of a frame are there", () => {
  const css = allStyles();
  for (const [, file] of css.matchAll(/url\((\/(?:frames|stickers)\/[^)]+)\)/g)) expect(existsSync(`public${file}`), file).toBe(true);
});

test("every frame has a name in every language", () => {
  for (const locale of ["en", "es", "ar"]) {
    const names = JSON.parse(readFileSync(`messages/${locale}.json`, "utf8")).look;
    for (const frame of FRAMES) expect(names.frames[frame], `${locale}: ${frame}`).toBeTruthy();
    for (const group of frameGroups) expect(names[group.name], `${locale}: ${group.name}`).toBeTruthy();
  }
});
