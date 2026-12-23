import type { SupabaseClient } from "@supabase/supabase-js";
import { ACTIVITY_COLUMNS, type ActivityRow } from "@/lib/todos/activity";
import { TODO_COLUMNS } from "@/lib/todos/query";
import { COMMENT_COLUMNS, type CommentRow } from "@/lib/todos/timeline";
import { toProfiles, toTodos, type OverviewRow, type Todo, type TodoRow } from "@/lib/todos/view";
import type { Details } from "./build";
import type { ExportOptions } from "./options";
import { ExportTooLarge, readAll } from "./read";

export { ExportTooLarge };

/** The most cards one export holds. Past it nothing is made, as a file with some of a board left out would pass for all of it. */
export const MAX_CARDS = 2000;

/**
 * Everything is read through the person's own session, so what row-level security lets them read is all that can be in a file.
 * The cards, with their parents only where the person can see them, and the people shown on each.
 */
export async function loadTodos(supabase: SupabaseClient, userId: string): Promise<Todo[]> {
  const [todos, overview, profiles] = await Promise.all([
    readAll<TodoRow>((from, to) => supabase.from("todos").select(TODO_COLUMNS).order("id").range(from, to)),
    readAll<OverviewRow>((from, to) => supabase.rpc("todo_overview").order("todo_id").range(from, to)),
    readAll<{ id: string; display_name: string; avatar_url: string | null }>((from, to) => supabase.from("profiles").select("id, display_name, avatar_url").order("id").range(from, to)),
  ]);
  return toTodos(todos, overview, userId, toProfiles(profiles));
}

/** The longest list of ids sent in one query: a long one would not fit in the address. */
const CHUNK = 100;

async function rowsFor<T extends { todo_id: string }>(ids: readonly string[], read: (chunk: string[], from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: unknown }>): Promise<Map<string, T[]>> {
  const found = new Map<string, T[]>();
  for (let i = 0; i < ids.length; i += CHUNK) {
    const chunk = ids.slice(i, i + CHUNK);
    for (const row of await readAll<T>((from, to) => read(chunk, from, to))) {
      const rows = found.get(row.todo_id);
      if (rows) rows.push(row);
      else found.set(row.todo_id, [row]);
    }
  }
  return found;
}

/** The comments and the activity of these cards, for the ones the person asked to have. */
export async function loadDetails(supabase: SupabaseClient, ids: readonly string[], options: Pick<ExportOptions, "comments" | "activity">): Promise<Details> {
  const [comments, activity] = await Promise.all([
    options.comments ? rowsFor<CommentRow & { todo_id: string }>(ids, (chunk, from, to) => supabase.from("todo_entries").select(`todo_id, ${COMMENT_COLUMNS}`).in("todo_id", chunk).is("deleted_at", null).order("id").range(from, to)) : new Map<string, CommentRow[]>(),
    options.activity ? rowsFor<ActivityRow & { todo_id: string }>(ids, (chunk, from, to) => supabase.from("todo_activity").select(`todo_id, ${ACTIVITY_COLUMNS}`).in("todo_id", chunk).order("id").range(from, to)) : new Map<string, ActivityRow[]>(),
  ]);
  return { comments, activity, invitees: await inviteeNames(supabase, activity) };
}

/** Who each invitation in the activity was to, as the card's screen shows it: only the owner of a card is told, and no address is given. */
async function inviteeNames(supabase: SupabaseClient, activity: ReadonlyMap<string, ActivityRow[]>): Promise<Map<string, string>> {
  const cards = [...activity].filter(([, rows]) => rows.some((r) => r.invite_id)).map(([id]) => id);
  const names = new Map<string, string>();
  for (let i = 0; i < cards.length; i += 10) {
    const answers = await Promise.all(cards.slice(i, i + 10).map((id) => supabase.rpc("get_activity_invitees", { p_todo_id: id })));
    for (const { data, error } of answers) {
      if (error) throw new Error("Couldn't read the invitations.");
      for (const row of (data ?? []) as { invite_id: string; display_name: string }[]) names.set(row.invite_id, row.display_name);
    }
  }
  return names;
}

export function assertSmallEnough(ids: readonly string[]) {
  if (ids.length > MAX_CARDS) throw new ExportTooLarge();
}
