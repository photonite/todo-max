import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth";
import { isColor } from "@/lib/todos/notes";
import { buildBoards, buildSharedBoards } from "@/lib/todos/boards";
import { orderTodos } from "@/lib/todos/order";
import { BoardFlags } from "../_components/board-flags";
import type { BoardSharingInfo } from "../_components/board-sharing-panel";

/** The board flags. They live in the layout, so they stay put while the board under them changes. */
export async function Flags() {
  // Checking the session reads the time, which must not be baked into the page around it: the boards are read for each request.
  const { supabase, user } = await requireUser();
  const t = await getTranslations("boards");
  const [rows, preference, notes, overview, placed, spots, sharedBoards, sharedCards, sharedSorts, members, invites, links, profiles, contacts] = await Promise.all([
    supabase.from("boards").select("id, name, color, sort, surface, surface_tint, is_shared, share_order, share_styling").order("position"),
    supabase.from("board_preferences").select("sort, default_name, default_color, default_surface, default_surface_tint").maybeSingle(),
    supabase.from("todos").select("id, color, status, title, due_date, created_at, todo_pins(user_id)"),
    supabase.rpc("todo_overview"),
    supabase.from("todo_boards").select("todo_id, board_id"),
    supabase.from("todo_positions").select("todo_id, position"),
    supabase.rpc("get_shared_boards"),
    supabase.from("board_cards").select("todo_id, board_id"),
    supabase.from("board_member_sorts").select("board_id, sort"),
    supabase.from("board_members").select("board_id, user_id, role").is("ended_at", null),
    supabase.from("board_invites").select("id, board_id, invited_email").is("accepted_at", null).is("declined_at", null).is("revoked_at", null),
    supabase.from("board_links").select("board_id").is("revoked_at", null),
    supabase.from("profiles").select("id, display_name, avatar_url"),
    supabase.from("invite_contacts").select("canonical, email").order("last_invited_at", { ascending: false }),
  ]);
  if (rows.error || preference.error) return null;
  if (sharedBoards.error || sharedCards.error || sharedSorts.error || members.error || invites.error || links.error || profiles.error || contacts.error) throw new Error("Couldn't load shared boards.");
  const roles = new Map((members.data ?? []).filter((m) => m.user_id === user.id).map((m) => [m.board_id, m.role]));
  const boards = [
    ...buildBoards(preference.data, rows.data ?? [], t("defaultName")).map((b) => ({ ...b, ownerId: user.id })),
    ...buildSharedBoards(sharedBoards.data ?? [], sharedSorts.data ?? []).map((b) => ({ ...b, canManage: b.id !== null && roles.get(b.id) === "admin" })),
  ];
  const people = new Map((profiles.data ?? []).map((p) => [p.id, p]));
  const sharing: Record<string, BoardSharingInfo> = {};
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
    };
  }
  // What each board looks like in the panel: a few of its open notes, as small ones pinned on it. Subtasks are not notes of their own.
  const parents = new Map(((overview.data ?? []) as { todo_id: string; parent_id: string | null }[]).map((o) => [o.todo_id, o.parent_id]));
  const where = new Map((placed.data ?? []).map((r) => [r.todo_id as string, r.board_id as string]));
  const spot = new Map((spots.data ?? []).map((p) => [p.todo_id as string, p.position as number]));
  const looks: Record<string, { colors: string[]; count: number; total: number; done: number }> = {};
  const open = (notes.data ?? []).filter((n) => n.status !== "done" && !parents.get(n.id)).map((n) => ({ ...n, pinned: n.todo_pins.length > 0 }));
  for (const b of boards) {
    const key = b.id ?? "default";
    // In the order the board shows them, so the little board is the real one in miniature.
    const shared = new Set((sharedCards.data ?? []).filter((c) => c.board_id === b.id).map((c) => c.todo_id));
    const here = orderTodos(open.filter((n) => b.isShared ? shared.has(n.id) : (where.get(n.id) ?? "default") === key), b.sort, spot);
    const cards = (notes.data ?? []).filter((n) => !parents.get(n.id) && (b.isShared ? shared.has(n.id) : (where.get(n.id) ?? "default") === key));
    looks[key] = { colors: here.slice(0, 6).map((n) => n.color).filter((c) => isColor(c)), count: here.length, total: cards.length, done: cards.filter((n) => n.status === "done").length };
  }
  return <BoardFlags boards={boards} looks={looks} sharing={sharing} userId={user.id} userEmail={user.email ?? ""} suggestions={contacts.data ?? []} />;
}
