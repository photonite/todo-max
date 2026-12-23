/** The longest a name is, in characters a person sees, and in bytes: devices keep file names to 255 of them, with the date and extension still to come. */
const NAME_MAX = 80;
const BYTES_MAX = 200;

/** A title as a file name any device accepts: no separators, no characters a system reserves, no leading dots. */
function stem(title: string): string {
  const clean = title
    .replace(/[\u0000-\u001f\u007f-\u009f\\/:*?"<>|\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+|\.+$/g, "");
  let out = "";
  let bytes = 0;
  for (const ch of [...clean].slice(0, NAME_MAX)) {
    bytes += new TextEncoder().encode(ch).length;
    if (bytes > BYTES_MAX) break;
    out += ch;
  }
  return out.trim();
}

/** The file's name and the header that saves it under that name: the same name in plain letters, and in full for browsers that read it. */
export function exportFile(title: string, fallback: string, now: Date, extension: "json" | "md") {
  const name = `${stem(title) || fallback}-${now.toISOString().slice(0, 10)}.${extension}`;
  const plain = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  const full = encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return { name, disposition: `attachment; filename="${plain}"; filename*=UTF-8''${full}` };
}
