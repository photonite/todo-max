import type { ImportError, Summary } from "./parse";
import type { Place } from "./write";

export type Problem = { key: ImportError["key"] | "tooManyBoards" | "failed" | "network"; card?: string; field?: string; incomplete?: boolean };
export type Preview = { ok: true; summary: Summary } | { ok: false; problem: Problem };
export type Made = { ok: true; where: string } | { ok: false; problem: Problem };

/** The query that says where a card file's cards go. Nothing for Unsorted, where they go by default. */
function query(preview: boolean, into: Place): string {
  const params = new URLSearchParams();
  if (preview) params.set("preview", "1");
  if (typeof into === "object") { params.set("board", into.board); if (into.shared) params.set("shared", "1"); } else if (into === "focus") params.set("board", "focus");
  return params.size ? `?${params}` : "";
}

async function send(text: string, preview: boolean, ask: typeof fetch, into: Place): Promise<{ status: number; body: Record<string, unknown> } | null> {
  try {
    const response = await ask(`/api/import${query(preview, into)}`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: text });
    return { status: response.status, body: (await response.json().catch(() => ({}))) as Record<string, unknown> };
  } catch {
    return null;
  }
}

/**
 * What the server said was wrong, as a problem the person's language can say. Anything it did not say is just a failure. When `writing`,
 * only the server's own "failed" says nothing was kept: no answer, or a 5xx from something in between, may follow writes that were made.
 */
function problemOf(answer: { status: number; body: Record<string, unknown> } | null, writing = false): Problem {
  if (!answer) return writing ? { key: "failed", incomplete: true } : { key: "network" };
  const { status, body } = answer;
  const key = String(body.key ?? body.error ?? "");
  if (status === 413) return { key: "tooLarge" };
  if (status === 409) return { key: "tooManyBoards" };
  if (status === 400 && ["notJson", "notExport", "newerVersion", "tooLarge", "tooMany", "tooDeep", "invalid", "unfinishedParts"].includes(key)) {
    return { key: key as Problem["key"], card: typeof body.card === "string" ? body.card : undefined, field: typeof body.field === "string" ? body.field : undefined };
  }
  const unknown = writing && status >= 500 && body.error !== "failed";
  return { key: "failed", ...((body.incomplete === true || unknown) && { incomplete: true }) };
}

/** Asks what a file holds. Nothing is made. */
export async function previewImport(text: string, ask: typeof fetch = fetch, into: Place = "unsorted"): Promise<Preview> {
  const answer = await send(text, true, ask, into);
  return answer?.status === 200 && answer.body.summary ? { ok: true, summary: answer.body.summary as Summary } : { ok: false, problem: problemOf(answer) };
}

/** Makes what the file holds, and says where to go to see it. A card file's cards go to `into`. */
export async function runImport(text: string, ask: typeof fetch = fetch, into: Place = "unsorted"): Promise<Made> {
  const answer = await send(text, false, ask, into);
  return answer?.status === 200 && typeof answer.body.where === "string" ? { ok: true, where: answer.body.where } : { ok: false, problem: problemOf(answer, true) };
}
