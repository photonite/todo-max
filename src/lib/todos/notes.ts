export const COLORS = ["yellow", "pink", "blue", "green", "orange", "lilac"] as const;
export const PAPERS = ["plain", "lined", "grid", "dotted"] as const;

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
