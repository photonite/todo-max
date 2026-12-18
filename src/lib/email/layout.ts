import { escapeHtml } from "@/lib/mail";
import { illustrations } from "./illustrations";
import { mark } from "./mark";
import { directionOf, DEFAULT_LOCALE, type Locale } from "@/i18n/locales";
import { APP_NAME, APP_SLUG } from "@/lib/brand";

/** The notes' own colors, as hex: mail clients have no custom properties. */
const notes: Record<string, string> = {
  yellow: "#fdf0a0", pink: "#fbd0df", blue: "#cde5f7", green: "#d5edc4", orange: "#fcd9b6", lilac: "#e4daf5",
};
const ink = "#2f2a3b";
const muted = "#6b6577";
const font = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/**
 * Text a person wrote, ready to put in an email: shortened, and with anything that looks like
 * an address broken up so mail clients don't turn it into a link. Not yet escaped.
 */
export function userText(s: string, max: number) {
  const chars = [...s];
  const short = chars.length > max ? `${chars.slice(0, max).join("").trimEnd()}…` : s;
  return short.replace(/:\/\//g, ":​//").replace(/([\p{L}\p{N}])\.(?=\p{L}{2})/gu, "$1.​").replace(/@/g, "@​");
}

export type Action = { label: string; url: string };
export type EmailContent = {
  /** What happened, in one line, above the note. */
  headline: string;
  picture?: keyof typeof illustrations;
  note: {
    color?: string;
    title: string;
    done?: boolean;
    /** Small print under the title: a due date, what it is a part of. */
    meta?: string[];
    description?: string;
    subtasks?: { title: string; done: boolean }[];
    moreSubtasks?: number;
    /** "and 3 more", in the email's language. */
    moreText?: string;
    comments?: { author: string; body: string }[];
  };
  /** Paragraphs between the note and the buttons. */
  body?: string[];
  steps?: string[];
  main: Action;
  secondary?: Action;
  footer: string;
  /** The language of the email; English when not given. */
  locale?: Locale;
};

const e = escapeHtml;
/** The mark in the header: attached to the mail itself, so it shows without loading anything from a server and keeps working whatever the address of the app becomes. The name beside it is text, so the header still reads if the image is blocked. */
const MARK_CID = `mark@${APP_SLUG}`;
const lines = (s: string) => e(s).replace(/\n/g, "<br>");

function noteHtml(n: EmailContent["note"], side: "left" | "right") {
  let inner = `<div style="font-size:20px;line-height:28px;font-weight:600;${n.done ? "text-decoration:line-through;" : ""}">${n.done ? "&#9745;" : "&#9744;"}&nbsp; ${e(n.title)}</div>`;
  if (n.meta?.length) inner += `<div style="margin-top:4px;font-size:13px;line-height:18px;color:${muted};">${n.meta.map(e).join(" &middot; ")}</div>`;
  if (n.description) inner += `<div style="margin-top:14px;font-size:15px;line-height:23px;">${lines(n.description)}</div>`;
  if (n.subtasks?.length) {
    inner += `<div style="margin-top:14px;font-size:15px;line-height:25px;">${n.subtasks
      .map((s) => `<div>${s.done ? "&#9745;" : "&#9744;"}&nbsp; <span${s.done ? ` style="text-decoration:line-through;color:${muted};"` : ""}>${e(s.title)}</span></div>`)
      .join("")}${n.moreSubtasks ? `<div style="color:${muted};font-size:13px;">${e(n.moreText ?? `and ${n.moreSubtasks} more`)}</div>` : ""}</div>`;
  }
  for (const c of n.comments ?? []) {
    inner += `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-top:14px;table-layout:fixed;"><tr>
<td width="32" valign="top"><div style="width:32px;height:32px;border-radius:16px;background:${ink};color:#ffffff;font-size:14px;line-height:32px;text-align:center;">${e([...c.author][0]?.toUpperCase() ?? "?")}</div></td>
<td valign="top" style="padding-${side}:10px;"><div style="font-size:12px;line-height:16px;color:${muted};">${e(c.author)}</div>
<div style="margin-top:3px;background:#ffffff;border-radius:4px 12px 12px 12px;padding:8px 12px;font-size:15px;line-height:21px;">${lines(c.body)}</div></td>
</tr></table>`;
  }
  return `<div style="background:${notes[n.color ?? ""] ?? notes.yellow};border-radius:4px;padding:20px;text-align:${side};color:${ink};box-shadow:0 2px 6px rgba(47,42,59,.18);word-wrap:break-word;overflow-wrap:anywhere;">${inner}</div>`;
}

export function renderLayout(c: EmailContent) {
  const locale = c.locale ?? DEFAULT_LOCALE;
  const dir = directionOf(locale);
  const side = dir === "rtl" ? "right" : "left";
  const button = (a: Action) =>
    `<a href="${e(a.url)}" style="display:inline-block;background:${ink};color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;line-height:20px;padding:12px 26px;border-radius:999px;">${e(a.label)}</a>`;
  const html = `<!doctype html>
<html lang="${locale}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#f4f1ea;">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f4f1ea;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:480px;table-layout:fixed;font-family:${font};color:${ink};"><tr><td align="center">
<div style="font-size:15px;font-weight:700;letter-spacing:.3px;color:${muted};"><img src="cid:${MARK_CID}" width="28" height="28" alt="" style="border:0;vertical-align:middle;">&nbsp; <span style="vertical-align:middle;">${e(APP_NAME)}</span></div>
${c.picture ? `<img src="cid:${c.picture}@${APP_SLUG}" width="224" height="128" alt="" style="display:block;margin:12px auto 0;border:0;">` : ""}
<div style="margin:${c.picture ? "8px" : "18px"} 0 18px;font-size:22px;line-height:30px;font-weight:600;word-wrap:break-word;overflow-wrap:anywhere;">${e(c.headline)}</div>
${noteHtml(c.note, side)}
${(c.body ?? []).map((p) => `<p style="margin:20px 0 0;font-size:15px;line-height:23px;">${e(p)}</p>`).join("")}
${c.steps ? `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-top:14px;table-layout:fixed;"><tr>${c.steps
    .map((s, i) => `<td valign="top" align="center" style="padding:0 4px;"><div style="width:32px;height:32px;margin:0 auto;border-radius:16px;background:${Object.values(notes)[i]};border:2px solid ${ink};font-size:14px;font-weight:600;line-height:32px;">${i + 1}</div><div style="margin-top:6px;font-size:13px;line-height:18px;">${e(s)}</div></td>`)
    .join("")}</tr></table>` : ""}
<div style="margin-top:24px;">${button(c.main)}</div>
${c.secondary ? `<div style="margin-top:14px;"><a href="${e(c.secondary.url)}" style="color:${ink};font-size:14px;text-decoration:underline;">${e(c.secondary.label)}</a></div>` : ""}
<div style="margin-top:28px;font-size:12px;line-height:18px;color:${muted};">${e(c.footer)}</div>
</td></tr></table></td></tr></table></body></html>`;

  const n = c.note;
  const text = [
    c.headline,
    [
      `[${n.done ? "x" : " "}] ${n.title}`,
      ...(n.meta?.length ? [n.meta.join(" · ")] : []),
      ...(n.description ? ["", n.description] : []),
      ...(n.subtasks?.length ? ["", ...n.subtasks.map((s) => `  [${s.done ? "x" : " "}] ${s.title}`)] : []),
      ...(n.moreSubtasks ? [`  ${n.moreText ?? `and ${n.moreSubtasks} more`}`] : []),
      ...(n.comments ?? []).flatMap((m) => ["", `${m.author}: ${m.body}`]),
    ].join("\n"),
    ...(c.body ?? []),
    ...(c.steps ? [c.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")] : []),
    [c.main, ...(c.secondary ? [c.secondary] : [])].map((a) => `${a.label}: ${a.url}`).join("\n"),
    c.footer,
  ].join("\n\n") + "\n";

  const attachments = [
    { filename: "mark.png", content: Buffer.from(mark, "base64"), cid: MARK_CID, contentDisposition: "inline" as const },
    ...(c.picture
      ? [{ filename: `${c.picture}.png`, content: Buffer.from(illustrations[c.picture], "base64"), cid: `${c.picture}@${APP_SLUG}`, contentDisposition: "inline" as const }]
      : []),
  ];
  return { html, text, attachments };
}
