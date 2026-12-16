/** The emoji drawn in OpenMoji's black style, in the order the picker shows them. Files are in public/emoji. */
export const INK_EMOJI = [
  // answering
  ["👍", "1F44D"], ["👎", "1F44E"], ["👌", "1F44C"], ["👏", "1F44F"], ["🙏", "1F64F"], ["💪", "1F4AA"],
  ["🤝", "1F91D"], ["👀", "1F440"], ["✅", "2705"], ["❓", "2753"], ["❗", "2757"], ["💯", "1F4AF"],
  // feeling
  ["🙂", "1F642"], ["😄", "1F604"], ["😂", "1F602"], ["🤣", "1F923"], ["😅", "1F605"], ["😍", "1F60D"],
  ["😎", "1F60E"], ["🤔", "1F914"], ["😮", "1F62E"], ["😕", "1F615"], ["😢", "1F622"], ["😡", "1F621"],
  ["🥳", "1F973"], ["😴", "1F634"], ["❤️", "2764"], ["🎉", "1F389"], ["🔥", "1F525"], ["⭐", "2B50"],
  // planning
  ["📅", "1F4C5"], ["⏰", "23F0"], ["📍", "1F4CD"], ["💡", "1F4A1"], ["💰", "1F4B0"], ["🛒", "1F6D2"],
  ["🏠", "1F3E0"], ["🚗", "1F697"], ["✈️", "2708"], ["🏖️", "1F3D6"], ["📞", "1F4DE"], ["💻", "1F4BB"],
  ["📚", "1F4DA"], ["🍕", "1F355"], ["☕", "2615"], ["🎂", "1F382"], ["🎁", "1F381"], ["🐶", "1F436"],
] as const;

// Keyboards differ in whether they add U+FE0F ("draw this as an emoji"), so it is ignored when matching.
const bare = (s: string) => s.replace(/️/g, "");
const codes = new Map<string, string>(INK_EMOJI.map(([char, code]) => [bare(char), code]));
const segmenter = new Intl.Segmenter();

export type Piece = { text: string; code?: string };

/** Splits text into the emoji we draw and runs of everything else. */
export function inkPieces(text: string): Piece[] {
  if (!/[^\x00-\x7F]/.test(text)) return text ? [{ text }] : [];
  const pieces: Piece[] = [];
  let plain = "";
  for (const { segment } of segmenter.segment(text)) {
    const code = codes.get(bare(segment));
    if (!code) {
      plain += segment;
      continue;
    }
    if (plain) pieces.push({ text: plain });
    plain = "";
    pieces.push({ text: segment, code });
  }
  if (plain) pieces.push({ text: plain });
  return pieces;
}
