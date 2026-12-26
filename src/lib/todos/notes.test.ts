import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { COLORS, tilt } from "./notes";

describe("tilt", () => {
  test("is the same every time for the same id", () => {
    expect(tilt("0b9f3c1e-5a57-4a43-9b1a-6f2f3f0c2d11")).toBe(tilt("0b9f3c1e-5a57-4a43-9b1a-6f2f3f0c2d11"));
  });
  test("is slight, and varies between notes", () => {
    const angles = Array.from({ length: 200 }, (_, i) => tilt(`todo-${i}`));
    expect(Math.max(...angles.map(Math.abs))).toBeLessThanOrEqual(2);
    expect(new Set(angles).size).toBeGreaterThan(3);
  });
});

describe("contrast", () => {
  const css = readFileSync("src/app/styles/theme.css", "utf8");
  const from = css.indexOf(':root[data-theme="dark"] {');
  const dark = css.slice(from, css.indexOf("\n}", from));
  // Paper colors are plain values, overridden for dark. Ink is the same in both. The rest are light-dark().
  const token = (name: string, mode: 0 | 1, onPaper = false) => {
    const pair = css.match(new RegExp(`--${name}: light-dark\\((#[0-9a-f]{6}), (#[0-9a-f]{6})\\)`));
    if (pair) return pair[onPaper ? 1 : mode + 1];
    const plain = (mode ? dark : css).match(new RegExp(`--${name}: (#[0-9a-f]{6});`)) ?? css.match(new RegExp(`--${name}: (#[0-9a-f]{6});`));
    if (!plain) throw new Error(`no token --${name}`);
    return plain[1];
  };
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  const pairs = [
    ...COLORS.flatMap((c) => ["ink", "ink-muted", "danger"].map((text) => [text, `note-${c}`])),
    ...["foreground", "danger"].flatMap((text) => [[text, "background"], [text, "surface"]]),
  ];
  describe.each([0, 1] as const)("color mode %i", (mode) => {
    test.each(pairs)("%s on %s is at least 4.5:1", (text, background) => {
      // Paper keeps the light color scheme in both modes, so what is written on it does too.
      expect(ratio(token(text, mode, background.startsWith("note-")), token(background, mode))).toBeGreaterThanOrEqual(4.5);
    });
  });
});
