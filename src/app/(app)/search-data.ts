import { getTranslations } from "next-intl/server";
import type { createClient } from "@/lib/supabase/server";
import { buildBoards, buildPlacements, buildSharedBoards, placesOf, UNSORTED, unsortedBoard } from "@/lib/todos/boards";
import { factsOf } from "@/lib/todos/filters";
import { TODO_COLUMNS } from "@/lib/todos/query";
import { SEARCHED, type SearchBoard, type SearchCard } from "@/lib/todos/search";
import { toProfiles, toTodos, type OverviewRow, type Person, type TodoRow } from "@/lib/todos/view";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** What can be searched for this person, read as them: every card they can see, and the boards they are on. */
export async function loadSearchData(supabase: Supabase, userId: string) {
  const tb = await getTranslations("boards");
  const [todoRows, overview, profiles, preference, boardRows, placedRows, sharedBoards, sharedCards, sharedSorts, focusRows] = await Promise.all([
    supabase.from("todos").select(TODO_COLUMNS),
    supabase.rpc("todo_overview"),
    supabase.from("profiles").select("id, display_name, avatar_url"),
    supabase.from("board_preferences").select("sort, default_name, default_color, default_surface, default_surface_tint").maybeSingle(),
    supabase.from("boards").select("id, name, color, sort, surface, surface_tint, is_shared, share_order, share_styling").order("position"),
    supabase.from("todo_boards").select("todo_id, board_id"),
    supabase.rpc("get_shared_boards"),
    supabase.from("board_cards").select("todo_id, board_id"),
    supabase.from("board_member_sorts").select("board_id, sort"),
    supabase.from("todo_focus").select("todo_id"),
  ]);
  if (todoRows.error || overview.error || profiles.error || preference.error || boardRows.error || placedRows.error || sharedBoards.error || sharedCards.error || sharedSorts.error || focusRows.error) {
    throw new Error("Couldn't load the search.");
  }

  const people = toProfiles(profiles.data);
  const todos = toTodos(todoRows.data as TodoRow[], overview.data as OverviewRow[], userId, people);
  const boards: SearchBoard[] = [
    ...buildBoards(preference.data, boardRows.data ?? [], tb("defaultName")),
    ...buildSharedBoards(sharedBoards.data ?? [], sharedSorts.data ?? []),
    unsortedBoard(tb("unsorted")),
  ].map((b) => ({ id: b.id, name: b.name, color: b.color, shared: !!b.isShared, surface: b.surface, tint: b.tint }));
  const known = new Set(boards.map((b) => b.id));

  // A card is on the boards the person put it on, and on every shared board it has been added to. A card they have not put on
  // a board is in Unsorted, a card they can only see through a shared board included.
  const byId = new Map(todos.map((t) => [t.id, t]));
  const placed = buildPlacements(placedRows.data ?? [], focusRows.data ?? [], sharedCards.data ?? []);
  const onShared = new Map<string, string[]>();
  for (const c of sharedCards.data ?? []) onShared.set(c.todo_id, [...(onShared.get(c.todo_id) ?? []), c.board_id]);
  const rootOf = (todo: (typeof todos)[number]) => {
    let at = todo;
    // A todo cannot be its own ancestor, but a loop must never hang a page.
    for (let i = 0; i < 20; i++) {
      const parent = at.parentId ? byId.get(at.parentId) : undefined;
      if (!parent) break;
      at = parent;
    }
    return at;
  };

  const cards: SearchCard[] = todos.map((todo) => {
    const root = rootOf(todo);
    const places = placesOf(root, byId, placed);
    const found: (string | null)[] = places.length ? [...places] : [UNSORTED];
    for (const id of onShared.get(root.id) ?? []) if (known.has(id) && !found.includes(id)) found.push(id);
    return {
      id: todo.id,
      kind: todo.kind,
      title: todo.title,
      description: todo.description ? todo.description.slice(0, SEARCHED) : null,
      color: todo.color,
      paper: todo.paper,
      frame: todo.frame,
      size: todo.size ?? null,
      status: todo.status,
      parentId: todo.parentId,
      noteId: root.id,
      noteTitle: root.title,
      boards: found,
      created_at: todo.created_at,
      facts: factsOf(todo, todos),
    };
  });

  const present = (list: Person[]) => [...new Map(list.map((p) => [p.id, p])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const assigneeIds = new Set(cards.flatMap((c) => c.facts.assignees));
  return {
    cards,
    // Unsorted is a place to search only while a card is in it.
    boards: boards.filter((b) => b.id !== UNSORTED || cards.some((c) => c.boards.includes(UNSORTED))),
    owners: present(todos.map((t) => t.owner)),
    assignees: present(todos.flatMap((t) => t.assignees).filter((p) => assigneeIds.has(p.id))),
    profiles: profiles.data ?? [],
    people,
  };
}
