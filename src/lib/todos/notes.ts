export const COLORS = ["yellow", "pink", "blue", "green", "orange", "lilac"] as const;
export const PAPERS = ["plain", "lined", "grid", "dotted"] as const;

/** A frame one person draws around a note, for themselves. */
export const FRAMES = ["marker", "dashed", "tape", "double", "stars", "flowers", "glitter", "paperclip", "washi", "fire", "heart", "corners", "seal", "coffee"] as const;
export type Frame = (typeof FRAMES)[number];
export const isFrame = (value: string): value is Frame => (FRAMES as readonly string[]).includes(value);

/** How big a note is on one person's board, when it isn't the normal size. */
export const SIZES = ["small", "large"] as const;
export type Size = (typeof SIZES)[number];
export const isSize = (value: string): value is Size => (SIZES as readonly string[]).includes(value);

export type Color = (typeof COLORS)[number];
export type Paper = (typeof PAPERS)[number];

export const isColor = (value: string): value is Color => (COLORS as readonly string[]).includes(value);
export const isPaper = (value: string): value is Paper => (PAPERS as readonly string[]).includes(value);

export const randomColor = (): Color => COLORS[Math.floor(Math.random() * COLORS.length)];

const ANGLES = [-2, -1.4, -0.8, 0.8, 1.4, 2];

/** A small rotation that is always the same for the same id, so notes don't shuffle on refresh. */
export function tilt(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return ANGLES[hash % ANGLES.length];
}

/** Each paper drawn small, in a 22x22 box, for the buttons that choose it. */
export const paperMarks = {
  plain: "",
  lined: "M4 6.5h12M4 10h12M4 13.5h12",
  grid: "M7 3v14M13 3v14M3 7h14M3 13h14",
  dotted: "M5.5 5.5h.01M10 5.5h.01M14.5 5.5h.01M5.5 10h.01M10 10h.01M14.5 10h.01M5.5 14.5h.01M10 14.5h.01M14.5 14.5h.01",
};
