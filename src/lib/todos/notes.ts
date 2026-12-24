export const COLORS = ["yellow", "pink", "blue", "green", "orange", "lilac"] as const;
export const PAPERS = ["plain", "kraft", "crumpled", "vstripes", "hstripes", "checks", "polka", "diagonal", "waves", "confetti", "grain", "starry", "hearts", "linen", "leaves", "clouds"] as const;

/** A frame one person draws around a note, for themselves. */
export const FRAMES = ["marker", "dashed", "tape", "double", "stars", "flowers", "glitter", "paperclip", "washi", "fire", "heart", "corners", "seal", "pushpin", "binder", "stitched", "stamp", "rainbow", "polaroid", "ribbon", "moon", "sun", "butterfly", "sunflower", "vacation", "flight", "trip", "wedding", "sport", "shopping", "gift", "birthday", "party", "school", "work", "urgent", "idea", "done", "deadline", "home", "cleaning", "plant", "key", "paw", "cat", "piggy", "health", "gym", "coffee", "pizza", "calendar", "call", "mail", "place", "car", "shopping-cart", "book", "movie", "music", "camera", "trophy", "rocket", "christmas", "snow", "rain", "rainbow-sticker"] as const;
export type Frame = (typeof FRAMES)[number];
/** Frames that are one drawing stuck on a corner, and frames that are a bit of tape. Styled by kind, so a new one needs no new selector. */
export const STICKER_FRAMES: readonly Frame[] = ["fire", "heart", "seal", "ribbon", "moon", "sun", "butterfly", "sunflower", "vacation", "flight", "trip", "wedding", "sport", "shopping", "gift", "birthday", "party", "school", "work", "urgent", "idea", "done", "deadline", "home", "cleaning", "plant", "key", "paw", "cat", "piggy", "health", "gym", "coffee", "pizza", "calendar", "call", "mail", "place", "car", "shopping-cart", "book", "movie", "music", "camera", "trophy", "rocket", "christmas", "snow", "rain", "rainbow-sticker"];
export const TAPE_FRAMES: readonly Frame[] = ["paperclip", "pushpin", "binder", "washi", "corners"];
export const frameKind = (frame: Frame): "sticker" | "tape" | undefined => (STICKER_FRAMES.includes(frame) ? "sticker" : TAPE_FRAMES.includes(frame) ? "tape" : undefined);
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
