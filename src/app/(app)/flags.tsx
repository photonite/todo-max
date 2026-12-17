import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth";
import { isColor } from "@/lib/todos/notes";
import type { Board } from "@/lib/todos/boards";
import { isSort, orderTodos } from "@/lib/todos/order";
import { BoardFlags } from "../_components/board-flags";

/** The board flags. They live in the layout, so they stay put while the board under them changes. */
export async function Flags() {
  const { supabase } = await requireUser();
  const t = await getTranslations("boards");
  const [rows, preference, notes, overview, placed, spots] = await Promise.all([
    supabase.from("boards").select("id, name, color, sort").order("position"),
    supabase.from("board_preferences").select("sort, default_name, default_color").maybeSingle(),
    supabase.from("todos").select("id, color, status, title, due_date, created_at, todo_pins(user_id)"),
    supabase.rpc("todo_overview"),
    supabase.from("todo_boards").select("todo_id, board_id"),
    supabase.from("todo_positions").select("todo_id, position"),
  ]);
  if (rows.error || preference.error) return null;
  const boards: Board[] = [
    { id: null, name: preference.data?.default_name ?? t("defaultName"), color: isColor(preference.data?.default_color ?? "") ? (preference.data!.default_color as Board["color"]) : "yellow", sort: isSort(preference.data?.sort) ? preference.data.sort : "newest" },
    ...(rows.data ?? []).map((b) => ({ id: b.id as string, name: b.name as string, color: b.color as Board["color"], sort: (isSort(b.sort) ? b.sort : "newest") as Board["sort"] })),
  ];
  // What each board looks like in the panel: a few of its open notes, as small ones pinned on it. Subtasks are not notes of their own.
  const parents = new Map(((overview.data ?? []) as { todo_id: string; parent_id: string | null }[]).map((o) => [o.todo_id, o.parent_id]));
  const where = new Map((placed.data ?? []).map((r) => [r.todo_id as string, r.board_id as string]));
  const spot = new Map((spots.data ?? []).map((p) => [p.todo_id as string, p.position as number]));
  const looks: Record<string, { colors: string[]; count: number }> = {};
  const open = (notes.data ?? []).filter((n) => n.status !== "done" && !parents.get(n.id)).map((n) => ({ ...n, pinned: n.todo_pins.length > 0 }));
  for (const b of boards) {
    const key = b.id ?? "default";
    // In the order the board shows them, so the little board is the real one in miniature.
    const here = orderTodos(open.filter((n) => (where.get(n.id) ?? "default") === key), b.sort, spot);
    looks[key] = { colors: here.slice(0, 6).map((n) => n.color).filter((c) => isColor(c)), count: here.length };
  }
  return <BoardFlags boards={boards} looks={looks} />;
}
