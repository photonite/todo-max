import { DEFAULT_LOCALE, fromAcceptLanguage, isLocale, LOCALE_COOKIE, type Locale } from "@/i18n/locales";
import { translatorFor } from "@/i18n/translate";
import { createClient } from "@/lib/supabase/server";
import { isBoardId } from "@/lib/todos/boards";
import { childrenOf, exportBoardFile, exportCard, exportEverything, idsIn } from "./build";
import { loadBoardRows, loadPositions, pickAll, pickBoard } from "./board";
import { exportFile } from "./filename";
import { renderJson } from "./json";
import { assertSmallEnough, ExportTooLarge, loadDetails, loadTodos } from "./load";
import { renderMarkdown } from "./markdown";
import { parseOptions } from "./options";
import type { ExportFile } from "./shape";

/** The language the person reads the app in: the one they chose, else the browser's. */
export function localeOf(request: Request): Locale {
  const chosen = request.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${LOCALE_COOKIE}=`))?.slice(LOCALE_COOKIE.length + 1);
  return isLocale(chosen) ? chosen : fromAcceptLanguage(request.headers.get("accept-language")) ?? DEFAULT_LOCALE;
}

const refuse = (status: number, message: string) => new Response(message, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Answers a request to export a card or a board. It reads only, and only through the person's own session, so a file holds what
 * row-level security lets them read and nothing more. Nothing is made unless all of it can be: a failure sends no part of a file.
 */
export async function serveExport(request: Request, scope: "card" | "board" | "all", id: string): Promise<Response> {
  // A page on another site must not be able to start a download for a person who is signed in here.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return refuse(403, "Invalid origin");

  const parsed = parseOptions(new URL(request.url).searchParams);
  if (!parsed.ok) return refuse(400, parsed.error);
  // Cards go with the board they are on, so a board export always has what is inside them.
  const options = scope === "card" ? parsed.options : { ...parsed.options, subcards: true };

  // Unsorted is not stored and has no export. The default board has no id of its own, so it is asked for as "default".
  if (scope === "board" && id === "unsorted") return refuse(404, "Not available");
  const isDefault = scope === "board" && id === "default";
  if (scope !== "all" && !isDefault && !isBoardId(id)) return refuse(400, "Invalid identifier");
  const boardId = isDefault ? null : id.toLowerCase();

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return refuse(401, "Authentication required");

  const locale = localeOf(request);
  const now = new Date();
  try {
    let file: ExportFile;
    let title: string;
    let fallback: string;
    const text = translatorFor(locale, "export");
    if (scope === "card") {
      let todos = await loadTodos(supabase, user.id);
      // Opened from a shared board that keeps order or looks together, the card is as that board shows it.
      const viewed = new URL(request.url).searchParams.get("board");
      const picked = viewed && isBoardId(viewed) ? pickBoard(todos, await loadBoardRows(supabase), viewed.toLowerCase(), translatorFor(locale, "boards")("defaultName"), true) : null;
      if (picked) todos = picked.todos;
      const positions = picked?.positions ?? new Map((options.arrangement ? await loadPositions(supabase) : []).map((p) => [p.todo_id, p.position]));
      const root = todos.find((t) => t.id === id.toLowerCase());
      if (!root) return refuse(404, "Not available");
      const ids = idsIn([root], childrenOf(todos), options.subcards);
      assertSmallEnough(ids);
      const made = exportCard(todos, root.id, options, await loadDetails(supabase, ids, options), now, positions);
      if (!made) return refuse(404, "Not available");
      file = made;
      title = root.title;
      fallback = text("fallbackCard");
    } else if (scope === "all") {
      const [todos, rows] = await Promise.all([loadTodos(supabase, user.id), loadBoardRows(supabase)]);
      const picked = pickAll(todos, rows, translatorFor(locale, "boards")("defaultName"), options.shared);
      const children = childrenOf(todos, !options.shared);
      // A card on several boards is read once.
      const ids = [...new Set([...picked.boards, picked.unsorted].flatMap((p) => idsIn(p.roots, children, true)))];
      assertSmallEnough(ids);
      file = exportEverything(picked, options, await loadDetails(supabase, ids, options), now);
      title = "";
      fallback = text("fallbackAll");
    } else {
      const [todos, rows] = await Promise.all([loadTodos(supabase, user.id), loadBoardRows(supabase)]);
      const picked = pickBoard(todos, rows, boardId, translatorFor(locale, "boards")("defaultName"), options.shared);
      if (!picked) return refuse(404, "Not available");
      const ids = idsIn(picked.roots, childrenOf(picked.todos, !options.shared), true);
      assertSmallEnough(ids);
      file = exportBoardFile(picked.board, picked.roots, picked.todos, options, await loadDetails(supabase, ids, options), picked.positions, now);
      title = picked.board.name;
      fallback = text("fallbackBoard");
    }
    const markdown = options.format === "markdown";
    const named = exportFile(title, fallback, now, markdown ? "md" : "json");
    const body = markdown ? renderMarkdown(file, { t: text, activity: translatorFor(locale, "activity"), tag: "iso", viewerId: user.id }) : renderJson(file);
    return new Response(body, {
      headers: {
        "Content-Type": markdown ? "text/markdown; charset=utf-8" : "application/json; charset=utf-8",
        "Content-Disposition": named.disposition,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof ExportTooLarge) return refuse(413, "Too large to export");
    console.error(`Export failed: ${error instanceof Error ? error.message : error} ${JSON.stringify({ scope, id })}`);
    return refuse(500, "Couldn't export");
  }
}
