import type { SupabaseClient } from "@supabase/supabase-js";
import { boardOf, buildBoards, buildPlacements, buildSharedBoards, onBoard, UNSORTED, unsortedBoard, type Board } from "@/lib/todos/boards";
import { orderTodos, splitDone, type Sort } from "@/lib/todos/order";
import type { Todo } from "@/lib/todos/view";
import { childrenOf } from "./build";
import { readAll } from "./read";
import type { ExportBoard } from "./shape";

/** What decides which cards are on a board and in what order, as the board's own screen reads it. */
export type BoardRows = {
  preference: { sort?: unknown; unsorted_sort?: unknown; default_name?: string | null; default_color?: string | null; default_surface?: string | null; default_surface_tint?: string | null } | null;
  boards: Parameters<typeof buildBoards>[1];
  placed: { todo_id: string; board_id: string }[];
  focus: { todo_id: string }[];
  sharedBoards: Parameters<typeof buildSharedBoards>[0];
  sharedCards: { todo_id: string; board_id: string; shared_pinned: boolean; shared_position: number | null; shared_frame: unknown; shared_size: unknown }[];
  sharedSorts: { board_id: string; sort: unknown }[];
  positions: { todo_id: string; position: number }[];
};

/** Where the person put their cards in their own order. */
export const loadPositions = (supabase: SupabaseClient) =>
  readAll<BoardRows["positions"][number]>((from, to) => supabase.from("todo_positions").select("todo_id, position").order("todo_id").range(from, to));

export async function loadBoardRows(supabase: SupabaseClient): Promise<BoardRows> {
  const [preference, sharedBoards, boards, placed, focus, sharedCards, sharedSorts, positions] = await Promise.all([
    supabase.from("board_preferences").select("sort, unsorted_sort, default_name, default_color, default_surface, default_surface_tint").maybeSingle(),
    // The boards shared with the person are few, and come as one answer.
    supabase.rpc("get_shared_boards"),
    readAll<BoardRows["boards"][number]>((from, to) => supabase.from("boards").select("id, name, color, sort, surface, surface_tint, is_shared, share_order, share_styling").order("position").order("id").range(from, to)),
    readAll<BoardRows["placed"][number]>((from, to) => supabase.from("todo_boards").select("todo_id, board_id").order("todo_id").order("board_id").range(from, to)),
    readAll<BoardRows["focus"][number]>((from, to) => supabase.from("todo_focus").select("todo_id").order("todo_id").range(from, to)),
    readAll<BoardRows["sharedCards"][number]>((from, to) => supabase.from("board_cards").select("todo_id, board_id, shared_pinned, shared_position, shared_frame, shared_size").order("todo_id").order("board_id").range(from, to)),
    readAll<BoardRows["sharedSorts"][number]>((from, to) => supabase.from("board_member_sorts").select("board_id, sort").order("board_id").range(from, to)),
    loadPositions(supabase),
  ]);
  if (preference.error || sharedBoards.error) throw new Error("Couldn't read the boards.");
  return { preference: preference.data, boards, placed, focus, sharedBoards: sharedBoards.data as BoardRows["sharedBoards"], sharedCards, sharedSorts, positions };
}

export type PickedBoard = { board: ExportBoard; roots: Todo[]; todos: Todo[]; positions: Map<string, number> };

const exported = (b: Board): ExportBoard => ({ id: b.id, name: b.name, color: b.color, sort: b.sort, surface: b.surface, tint: b.tint });

/**
 * One of the person's boards (null is the default one) with the cards on it, in the order the board shows them. Unsorted is not one of
 * them unless `withUnsorted`. Cards that belong to other people are left out when `shared` is off. A card inside another goes with it, not on its own.
 */
export function pickBoard(todos: readonly Todo[], rows: BoardRows, id: string | null, defaultName: string, shared: boolean, withUnsorted = false): PickedBoard | null {
  const boards = [...buildBoards(rows.preference, rows.boards, defaultName), ...buildSharedBoards(rows.sharedBoards, rows.sharedSorts), ...(withUnsorted ? [{ ...unsortedBoard(""), sort: (rows.preference?.unsorted_sort as Sort | undefined) ?? "newest" }] : [])];
  const current = boards.find((b) => b.id === id);
  if (!current) return null;
  // When the members of a shared board keep its order together, the pins and places are the board's. The same for frames and sizes.
  const cards = new Map(rows.sharedCards.filter((c) => c.board_id === id).map((c) => [c.todo_id, c]));
  const togetherOrder = !!current.isShared && !!current.shareOrder;
  const togetherLook = !!current.isShared && !!current.shareStyling;
  const positions = new Map<string, number>(togetherOrder
    ? [...cards.values()].filter((c) => c.shared_position !== null).map((c) => [c.todo_id, c.shared_position as number])
    : rows.positions.map((p) => [p.todo_id, p.position]));
  const shown = todos.map((t) => {
    const card = cards.get(t.id);
    if (!card || (!togetherOrder && !togetherLook)) return t;
    return {
      ...t,
      ...(togetherOrder && { pinned: card.shared_pinned }),
      ...(togetherLook && { frame: (card.shared_frame as Todo["frame"]) ?? null, size: (card.shared_size as Todo["size"]) ?? null }),
    };
  });
  const byId = new Map(shown.map((t) => [t.id, t]));
  const placements = buildPlacements(rows.placed, rows.focus, rows.sharedCards);
  const common = new Map(rows.sharedCards.filter((c) => c.board_id === id).map((c) => [c.todo_id, c.board_id]));
  const roots = shown.filter((t) => !t.parentId && (current.isShared ? boardOf(t, byId, common) === id : onBoard(t, byId, placements, id)));
  // Without the cards of others, a card of the person's inside one of theirs stands on the board in its place.
  const inside = childrenOf(shown);
  const own = (t: Todo): Todo[] => (t.role === "owner" ? [t] : inside(t.id).flatMap(own));
  const here = shared ? roots : roots.flatMap(own);
  const { active, done } = splitDone(orderTodos(here, current.sort as Sort, positions));
  return { board: exported(current), roots: [...active, ...done], todos: shown, positions };
}

/** Every board the person has, the default one first, then Unsorted: for exporting everything. Cards on several boards are on each. */
export function pickAll(todos: readonly Todo[], rows: BoardRows, defaultName: string, shared: boolean): { boards: PickedBoard[]; unsorted: PickedBoard } {
  const ids = [...buildBoards(rows.preference, rows.boards, defaultName), ...buildSharedBoards(rows.sharedBoards, rows.sharedSorts)].map((b) => b.id);
  const pick = (id: string | null) => pickBoard(todos, rows, id, defaultName, shared, true) as PickedBoard;
  return { boards: ids.map(pick), unsorted: pick(UNSORTED) };
}
