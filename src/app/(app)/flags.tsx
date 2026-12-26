import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth";
import { isColor } from "@/lib/todos/notes";
import { boardOf, buildBoards, buildPlacements, buildSharedBoards, onBoard, unsortedBoard, type Board } from "@/lib/todos/boards";
import { orderTodos } from "@/lib/todos/order";
import { BoardFlags } from "@/app/_components/board/board-flags";
import type { BoardSharingInfo } from "@/app/_components/sharing/board-sharing-panel";

/** The board flags. They live in the layout, so they stay put while the board under them changes. */
export async function Flags() {
  // Checking the session reads the time, which must not be baked into the page around it: the boards are read for each request.
  const { supabase, user } = await requireUser();
  const t = await getTranslations("boards");
  const [rows, preference, notes, overview, placed, spots, sharedBoards, sharedCards, sharedSorts, members, invites, links, profiles, contacts, focusRows] = await Promise.all([
    supabase.from("boards").select("id, name, color, sort, surface, surface_tint, is_shared, share_order, share_styling").order("position"),
    supabase.from("board_preferences").select("sort, default_name, default_color, default_surface, default_surface_tint").maybeSingle(),
    supabase.from("todos").select("id, owner_id, color, status, title, due_date, created_at, todo_pins(user_id)"),
    supabase.rpc("todo_overview"),
    supabase.from("todo_boards").select("todo_id, board_id"),
    supabase.from("todo_positions").select("todo_id, position"),
    supabase.rpc("get_shared_boards"),
    supabase.from("board_cards").select("todo_id, board_id, shared_pinned, shared_position"),
    supabase.from("board_member_sorts").select("board_id, sort"),
    supabase.from("board_members").select("board_id, user_id, role").is("ended_at", null),
    supabase.from("board_invites").select("id, board_id, invited_email").is("accepted_at", null).is("declined_at", null).is("revoked_at", null),
    supabase.from("board_links").select("board_id").is("revoked_at", null),
    supabase.from("profiles").select("id, display_name, avatar_url"),
    supabase.from("invite_contacts").select("canonical, email").order("last_invited_at", { ascending: false }),
    supabase.from("todo_focus").select("todo_id"),
  ]);
  if (rows.error || preference.error) return null;
  if (sharedBoards.error || sharedCards.error || sharedSorts.error || members.error || invites.error || links.error || profiles.error || contacts.error || focusRows.error) throw new Error("Couldn't load shared boards.");
  const roles = new Map((members.data ?? []).filter((m) => m.user_id === user.id).map((m) => [m.board_id, m.role]));
  const boards: Board[] = [
    ...buildBoards(preference.data, rows.data ?? [], t("defaultName")).map((b) => ({ ...b, ownerId: user.id })),
    ...buildSharedBoards(sharedBoards.data ?? [], sharedSorts.data ?? []).map((b) => ({ ...b, canManage: b.id !== null && roles.get(b.id) === "admin" })),
  ];
  // Unsorted comes last and only while it has cards, so it is added here and taken off again below if it has none.
  boards.push(unsortedBoard(t("unsorted")));
  const people = new Map((profiles.data ?? []).map((p) => [p.id, p]));
  const sharing: Record<string, BoardSharingInfo> = {};
  // What to ask a person who leaves or deletes a shared board: how many cards of their own are on it, and where they could go.
  const ownIds = new Set((notes.data ?? []).filter((n) => n.owner_id === user.id).map((n) => n.id));
  const personal = boards.filter((b) => b.id && !b.isShared && !b.guest && !b.unsorted).map((b) => ({ id: b.id!, name: b.name }));
  for (const board of boards) {
    if (!board.id || !board.isShared || !board.ownerId) continue;
    sharing[board.id] = {
      members: [
        { id: board.ownerId, name: people.get(board.ownerId)?.display_name ?? "", avatar: people.get(board.ownerId)?.avatar_url ?? null, role: "owner" },
        ...(members.data ?? []).filter((m) => m.board_id === board.id).map((m) => ({
          id: m.user_id, name: people.get(m.user_id)?.display_name ?? "", avatar: people.get(m.user_id)?.avatar_url ?? null, role: m.role === "admin" ? "admin" as const : "member" as const,
        })),
      ],
      invites: (invites.data ?? []).filter((i) => i.board_id === board.id).map((i) => ({ id: i.id, email: i.invited_email })),
      linkOn: (links.data ?? []).some((l) => l.board_id === board.id),
      ownCards: (sharedCards.data ?? []).filter((c) => c.board_id === board.id && ownIds.has(c.todo_id)).length,
      boards: personal,
      canCreateBoard: (rows.data ?? []).length < 11,
    };
  }
  // What each board looks like in the panel: its open cards (top-level notes and pinned subtasks) in board order.
  const parents = new Map(((overview.data ?? []) as { todo_id: string; parent_id: string | null }[]).map((o) => [o.todo_id, o.parent_id]));
  const where = buildPlacements(placed.data ?? [], focusRows.data ?? [], sharedCards.data ?? []);
  const spot = new Map((spots.data ?? []).map((p) => [p.todo_id as string, p.position as number]));
  const allNotes = (notes.data ?? []).map((n) => ({ ...n, parentId: parents.get(n.id) ?? null, pinned: n.todo_pins.length > 0 }));
  const byId = new Map(allNotes.map((n) => [n.id, n]));
  const looks: Record<string, { colors: string[]; count: number; total: number; done: number }> = {};
  for (const b of boards) {
    const key = b.id ?? "default";
    // In the order the board shows them, so the little board and loading skeleton match the real board.
    const boardCards = new Map((sharedCards.data ?? []).filter((c) => c.board_id === b.id).map((c) => [c.todo_id as string, c]));
    const common = new Map([...boardCards.keys()].map((id) => [id, b.id as string]));
    const togetherOrder = !!b.isShared && !!b.shareOrder;
    const positions = togetherOrder
      ? new Map([...boardCards.values()].filter((c) => c.shared_position !== null).map((c) => [c.todo_id as string, c.shared_position as number]))
      : spot;
    const cards = allNotes
      .map((n) => (togetherOrder && boardCards.has(n.id) ? { ...n, pinned: boardCards.get(n.id)!.shared_pinned } : n))
      .filter((n) => (!n.parentId || n.pinned) && (b.isShared ? boardOf(n, byId, common) === b.id : onBoard(n, byId, where, b.id)));
    const here = orderTodos(cards.filter((n) => n.status !== "done"), b.sort, positions);
    looks[key] = { colors: here.slice(0, 16).map((n) => n.color).filter((c) => isColor(c)), count: here.length, total: cards.length, done: cards.filter((n) => n.status === "done").length };
  }
  if (!looks.unsorted?.total) { boards.pop(); delete looks.unsorted; }
  return <BoardFlags boards={boards} looks={looks} sharing={sharing} userId={user.id} userEmail={user.email ?? ""} suggestions={contacts.data ?? []} />;
}
