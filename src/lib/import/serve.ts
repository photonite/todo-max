import { revalidatePath } from "next/cache";
import { translatorFor } from "@/i18n/translate";
import { localeOf } from "@/lib/export/serve";
import { createClient } from "@/lib/supabase/server";
import { boardHref, isBoardId, MAX_BOARDS, UNSORTED } from "@/lib/todos/boards";
import { MAX_BYTES, parseImport } from "./parse";
import { supabaseWriter } from "./supabase-writer";
import { writePlan, type Place } from "./write";

const reply = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The body as text, read only as far as the limit: a request that goes past it is stopped, not read to its end. */
async function readBody(request: Request): Promise<string | null> {
  if (Number(request.headers.get("content-length")) > MAX_BYTES) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > MAX_BYTES) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/** Where a card file's cards are asked to go: `board=unsorted`, `board=focus`, or a board's id, with `shared=1` for one shared with others. */
function placeOf(params: URLSearchParams): Place | null {
  const board = params.get("board");
  if (board === null || board === UNSORTED) return "unsorted";
  if (board === "focus") return "focus";
  return isBoardId(board) ? { board: board.toLowerCase(), shared: params.get("shared") === "1" } : null;
}

/** Where to go to see what was made. */
const whereTo = (scope: string, board: string | null, place: Place) =>
  board ? boardHref(board) : scope !== "card" || place === "focus" ? "/" : place === "unsorted" ? `/b/${UNSORTED}` : boardHref(place.board);

/**
 * Answers a request to import a file: with `?preview=1` it only says what the file holds, and writes nothing; without, it makes it.
 * It writes only through the person's own session, and all of the file is checked before the first write.
 */
export async function serveImport(request: Request): Promise<Response> {
  // A page on another site must not be able to make cards for a person who is signed in here.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return reply(403, { error: "invalidOrigin" });

  // A form on another site can send text, but not JSON without asking first; so only JSON is taken.
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return reply(415, { error: "unsupported" });

  const params = new URL(request.url).searchParams;
  const place = placeOf(params);
  if (!place) return reply(400, { error: "failed" });

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return reply(401, { error: "authRequired" });

  const text = await readBody(request);
  if (text === null) return reply(413, { error: "tooLarge" });
  const parsed = parseImport(text);
  if (!parsed.ok) return reply(400, parsed.error);

  const writer = supabaseWriter({ supabase, user }, translatorFor(localeOf(request), "boards")("defaultName"));
  try {
    if (params.get("preview") === "1") {
      if (parsed.summary.boards && (await writer.boards()).count + parsed.summary.boards > MAX_BOARDS - 1) return reply(409, { error: "tooManyBoards" });
      return reply(200, { summary: parsed.summary });
    }
    const made = await writePlan(writer, parsed.plan, place);
    revalidatePath("/", "layout");
    if (!made.ok) return reply(made.reason === "tooManyBoards" ? 409 : 500, { error: made.reason, ...(made.incomplete && { incomplete: true }) });
    return reply(200, { where: whereTo(parsed.plan.scope, made.board, place) });
  } catch (error) {
    console.error(`Import failed: ${error instanceof Error ? error.message : error}`);
    // Past the preview, writes may have been made before this was thrown.
    return reply(500, { error: "failed", ...(params.get("preview") !== "1" && { incomplete: true }) });
  }
}
