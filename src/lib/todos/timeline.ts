import type { ActivityRow } from "./activity";

export type CommentRow = {
  id: number;
  author_id: string | null;
  author_name: string;
  body: string | null;
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
};

export const COMMENT_COLUMNS = "id, author_id, author_name, body, created_at, edited_at, deleted_at";
export const COMMENT_MAX = 2000;

/** Nothing anyone could see: whitespace and zero-width characters don't make a comment. */
export const isBlank = (text: string) => !text.replace(/[\s\p{Cf}\uFE0F]/gu, "");

export type TimelineItem =
  | { type: "event"; key: string; event: ActivityRow }
  | { type: "comment"; key: string; comment: CommentRow & { body: string } };

/** Events and comments as one list, oldest first. Deleted comments are left out. */
export function timeline(events: ActivityRow[], comments: CommentRow[]): TimelineItem[] {
  const items = [
    ...events.map((event) => ({ at: Date.parse(event.created_at), rank: 0, id: event.id, item: { type: "event", key: `e${event.id}`, event } as TimelineItem })),
    ...comments
      .filter((c): c is CommentRow & { body: string } => !c.deleted_at && c.body !== null)
      .map((comment) => ({ at: Date.parse(comment.created_at), rank: 1, id: comment.id, item: { type: "comment", key: `c${comment.id}`, comment } as TimelineItem })),
  ];
  return items.sort((a, b) => a.at - b.at || a.rank - b.rank || a.id - b.id).map((x) => x.item);
}

export type Token =
  | { type: "text"; text: string }
  | { type: "link"; text: string; href: string }
  | { type: "file"; label: "Google Doc" | "Google Sheet" | "Google Slides" | "Google Drive"; href: string };

export function googleFile(url: URL) {
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  if (url.hostname === "drive.google.com") return "Google Drive";
  if (url.hostname !== "docs.google.com") return null;
  if (url.pathname.startsWith("/document/")) return "Google Doc";
  if (url.pathname.startsWith("/spreadsheets/")) return "Google Sheet";
  if (url.pathname.startsWith("/presentation/")) return "Google Slides";
  return null;
}

/** Punctuation that ends a sentence rather than an address. A closing bracket stays if the address opened it. */
function trimEnd(address: string) {
  for (;;) {
    const last = address.at(-1)!;
    if (".,;:!?'\"".includes(last)) address = address.slice(0, -1);
    else if (last === ")" && address.split(")").length > address.split("(").length) address = address.slice(0, -1);
    else if (last === "]" && address.split("]").length > address.split("[").length) address = address.slice(0, -1);
    else return address;
  }
}

/** Splits a comment into plain text and the web addresses in it. */
export function tokenize(body: string): Token[] {
  const tokens: Token[] = [];
  let at = 0;
  for (const match of body.matchAll(/https?:\/\/[^\s<>"]+/gi)) {
    if (match.index > 0 && /[\p{L}\p{N}]/u.test(body[match.index - 1])) continue;
    const address = trimEnd(match[0]);
    const url = URL.parse(address);
    if (!url?.hostname) continue;
    if (match.index > at) tokens.push({ type: "text", text: body.slice(at, match.index) });
    const label = googleFile(url);
    tokens.push(label ? { type: "file", label, href: url.href } : { type: "link", text: address, href: url.href });
    at = match.index + address.length;
  }
  if (at < body.length) tokens.push({ type: "text", text: body.slice(at) });
  return tokens;
}
