import openmojiCodes from "./openmoji-codes.json";

/** The emoji offered in the picker, in display order. */
export const EMOJI_GROUPS = {
  responses: [
  ["👍", "1F44D"], ["👎", "1F44E"], ["👌", "1F44C"], ["👏", "1F44F"], ["🙏", "1F64F"], ["💪", "1F4AA"],
  ["🤝", "1F91D"], ["👀", "1F440"], ["✅", "2705"], ["❓", "2753"], ["❗", "2757"], ["💯", "1F4AF"],
  ["🙌", "1F64C"], ["🫶", "1FAF6"], ["🤗", "1F917"], ["🤷", "1F937"], ["🤦", "1F926"], ["🫡", "1FAE1"],
  ],
  feelings: [
  ["🙂", "1F642"], ["😄", "1F604"], ["😂", "1F602"], ["🤣", "1F923"], ["😅", "1F605"], ["😍", "1F60D"],
  ["😎", "1F60E"], ["🤔", "1F914"], ["😮", "1F62E"], ["😕", "1F615"], ["😢", "1F622"], ["😡", "1F621"],
  ["🥳", "1F973"], ["😴", "1F634"], ["❤️", "2764"], ["🎉", "1F389"], ["🔥", "1F525"], ["⭐", "2B50"],
  ["😀", "1F600"], ["😁", "1F601"], ["😆", "1F606"], ["😊", "1F60A"], ["🥰", "1F970"], ["😘", "1F618"],
  ["😉", "1F609"], ["😇", "1F607"], ["🤩", "1F929"], ["😋", "1F60B"], ["😜", "1F61C"], ["🥹", "1F979"],
  ["🥲", "1F972"], ["😭", "1F62D"], ["😬", "1F62C"], ["🤯", "1F92F"], ["😱", "1F631"], ["💀", "1F480"],
  ["💖", "1F496"], ["💕", "1F495"], ["💔", "1F494"], ["✨", "2728"], ["🌟", "1F31F"], ["💥", "1F4A5"],
  ["💤", "1F4A4"], ["🎈", "1F388"], ["🎊", "1F38A"], ["🏆", "1F3C6"],
  ],
  planning: [
  ["📅", "1F4C5"], ["⏰", "23F0"], ["📍", "1F4CD"], ["💡", "1F4A1"], ["💰", "1F4B0"], ["🛒", "1F6D2"],
  ["🏠", "1F3E0"], ["🚗", "1F697"], ["✈️", "2708"], ["🏖️", "1F3D6"], ["📞", "1F4DE"], ["💻", "1F4BB"],
  ["📚", "1F4DA"], ["🍕", "1F355"], ["☕", "2615"], ["🎂", "1F382"], ["🎁", "1F381"], ["🐶", "1F436"],
  ],
  productivity: [
  ["📝", "1F4DD"], ["📌", "1F4CC"], ["📎", "1F4CE"], ["📋", "1F4CB"], ["📓", "1F4D3"], ["📒", "1F4D2"],
  ["📁", "1F4C1"], ["🗂️", "1F5C2"], ["🗓️", "1F5D3"], ["🗒️", "1F5D2"], ["✏️", "270F"], ["🖊️", "1F58A"],
  ["📧", "1F4E7"], ["🔔", "1F514"], ["🔖", "1F516"], ["⏳", "23F3"], ["⏱️", "23F1"], ["🎯", "1F3AF"],
  ["🧠", "1F9E0"], ["🧩", "1F9E9"], ["🧹", "1F9F9"], ["🛠️", "1F6E0"], ["💼", "1F4BC"], ["🧾", "1F9FE"],
  ["📈", "1F4C8"], ["🗑️", "1F5D1"], ["🔗", "1F517"], ["🔍", "1F50D"], ["🧑‍💻", "1F9D1-200D-1F4BB"],
  ["🎨", "1F3A8"], ["📦", "1F4E6"], ["🧺", "1F9FA"], ["🛍️", "1F6CD"],
  ],
  travel: [
    ["🌴", "1F334"], ["🏝️", "1F3DD"], ["🏨", "1F3E8"], ["🧳", "1F9F3"], ["🚆", "1F686"], ["🚕", "1F695"],
    ["🗺️", "1F5FA"], ["🌅", "1F305"], ["📷", "1F4F7"], ["🏄", "1F3C4"], ["🏊", "1F3CA"], ["🍹", "1F379"],
  ],
  camping: [
    ["🏕️", "1F3D5"], ["⛺", "26FA"], ["🪵", "1FAB5"], ["🥾", "1F97E"], ["🎒", "1F392"], ["🌲", "1F332"],
    ["🚶", "1F6B6"], ["🏔️", "1F3D4"], ["🧭", "1F9ED"], ["🏞️", "1F3DE"], ["🚲", "1F6B2"], ["🌭", "1F32D"],
  ],
  study: [
    ["🎓", "1F393"], ["🏫", "1F3EB"], ["📖", "1F4D6"], ["🧪", "1F9EA"], ["🧮", "1F9EE"], ["📐", "1F4D0"],
  ],
  work: [
    ["🖥️", "1F5A5"], ["📊", "1F4CA"], ["🏢", "1F3E2"], ["🗃️", "1F5C3"],
  ],
  party: [
    ["🎶", "1F3B6"], ["🎵", "1F3B5"], ["🥂", "1F942"], ["🍾", "1F37E"], ["🍰", "1F370"], ["🪩", "1FAA9"],
    ["🍔", "1F354"], ["🎸", "1F3B8"],
  ],
} as const;

export const INK_EMOJI = Object.values(EMOJI_GROUPS).flat();

// Keyboards differ in whether they add U+FE0F ("draw this as an emoji"), so it is ignored when matching.
const bare = (s: string) => s.replace(/️/g, "");
const codes = new Map(openmojiCodes.map((code) => [
  bare(String.fromCodePoint(...code.split("-").map((part) => parseInt(part, 16)))),
  code,
]));
const segmenter = new Intl.Segmenter();

export type Piece = { text: string; code?: string };

/** Splits text into the emoji we draw and runs of everything else. */
export function inkPieces(text: string): Piece[] {
  if (!/[^\x00-\x7F]/.test(text)) return text ? [{ text }] : [];
  const pieces: Piece[] = [];
  let plain = "";
  for (const { segment } of segmenter.segment(text)) {
    const code = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20E3]/u.test(segment)
      ? codes.get(bare(segment))
      : undefined;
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

