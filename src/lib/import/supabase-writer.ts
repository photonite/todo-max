import type { requireUser } from "@/lib/auth";
import { addBoardMutation, saveSort } from "@/lib/todos/board-mutations";
import { isUncertainMutationStatus } from "@/lib/form-operations/mutation-outcome";
import { deleteBoardMutation } from "@/lib/todos/departure-mutations";
import { hasDue } from "@/lib/todos/kinds";
import { randomColor } from "@/lib/todos/notes";
import type { Writer } from "./write";

type Actor = Awaited<ReturnType<typeof requireUser>>;
/** `uncertain`: the write may still have been made, so a rollback that ran before it landed may leave it behind. */
const fail = (what: string, error: unknown, uncertain = false): never => {
  throw Object.assign(new Error(`${what}: ${error instanceof Error ? error.message : JSON.stringify(error)}`), { uncertain });
};

/**
 * The writes import makes, through the person's own session and the same functions the app saves with, so row-level security and
 * every rule of the database apply to an import as to a person typing. `defaultName` is what the default board is called until renamed.
 */
export function supabaseWriter(actor: Actor, defaultName: string): Writer {
  const { supabase, user } = actor;
  return {
    async boards() {
      const [boards, preference] = await Promise.all([
        supabase.from("boards").select("id, name"),
        supabase.from("board_preferences").select("default_name").maybeSingle(),
      ]);
      if (boards.error || preference.error) return fail("read boards", boards.error ?? preference.error);
      return { names: [...(boards.data ?? []).map((b) => b.name), preference.data?.default_name ?? defaultName], count: boards.data?.length ?? 0 };
    },
    async createBoard(board, id) {
      const made = await addBoardMutation(board.name, { color: board.color ?? undefined, surface: board.surface, tint: board.tint }, actor, (key) => key, () => defaultName, id);
      if (made.error || !made.id) fail("create board", made.error ?? "no id", !!made.uncertain);
    },
    async sortBoard(id, sort) {
      const { error } = await saveSort(supabase, user.id, id, sort);
      if (error) fail("sort board", error);
    },
    async deleteBoard(id) {
      const found = await supabase.from("boards").select("id").eq("id", id).maybeSingle();
      if (!found.error && !found.data) return;
      await deleteBoardMutation(id, actor);
    },
    async createCard(card, place, id) {
      const due = hasDue(card.kind) ? card.dueDate : null;
      const color = card.look.color ?? randomColor();
      const paper = card.look.paper ?? "plain";
      // A card on a board shared with others is made the way the app makes one there, so it is the board's as well as theirs.
      const { error, status } = typeof place === "object" && place.shared
        ? await supabase.rpc("create_board_card", {
          p_board_id: place.board, p_title: card.title, p_description: card.description, p_due_date: due, p_color: color, p_paper: paper,
          p_kind: card.kind, p_frame: card.look.frame, p_size: card.look.size ?? undefined, p_id: id,
        })
        : await supabase.rpc("create_personal_card", {
          p_title: card.title, p_description: card.description, p_due_date: due, p_color: color, p_paper: paper, p_kind: card.kind,
          p_frame: card.look.frame, p_size: card.look.size, p_board_id: typeof place === "object" ? place.board : null, p_id: id,
        });
      if (error) fail("create card", error, isUncertainMutationStatus(status));
    },
    async unsort(id) {
      // The database puts a card with no board on Focus; an import goes to Unsorted, which is the absence of any place.
      const { error } = await supabase.rpc("place_todo", { p_todo_id: id, p_from: "focus", p_to: null });
      if (error) fail("unsort card", error);
    },
    async addSubcard(parent, card) {
      const { data, error } = await supabase.rpc("add_subtask", { p_parent_id: parent, p_title: card.title, p_kind: card.kind });
      if (error || !data) return fail("add card", error ?? "no id");
      return data;
    },
    async describe(id, card) {
      const { data, error } = await supabase.from("todos").update({ description: card.description, due_date: hasDue(card.kind) ? card.dueDate : null }).eq("id", id).select("id");
      if (error || !data?.length) fail("describe card", error ?? "no row");
    },
    async attach(id, attachment) {
      const { error } = await supabase.rpc("add_attachment", { p_todo_id: id, p_name: attachment.name, p_url: attachment.url });
      if (error) fail("attach", error);
    },
    async setStatus(id, status) {
      const { error } = await supabase.rpc("set_todo_status", { p_todo_id: id, p_status: status });
      if (error) fail("set status", error);
    },
    async deleteCard(id) {
      const { error } = await supabase.from("todos").delete().eq("id", id);
      if (error) fail("delete card", error);
    },
  };
}
