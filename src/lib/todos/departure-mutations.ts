import { revalidatePath } from "next/cache";
import type { requireUser } from "@/lib/auth";
import { isBoardId } from "./boards";

type Actor = Awaited<ReturnType<typeof requireUser>>;

export async function leaveTodoMutation(id: string, { supabase }: Actor) {
  const { error } = await supabase.rpc("leave_todo", { p_todo_id: id });
  if (error) throw new Error("Couldn't leave the todo.");
  revalidatePath("/", "layout");
  return "/";
}

export async function deleteTodoMutation(id: string, { supabase }: Actor) {
  const { data, error } = await supabase.from("todos").delete().eq("id", id).select("id").maybeSingle();
  if (error) throw new Error("Couldn't delete the todo.");
  if (!data) {
    // Already deleted (e.g. a retry after a lost response) succeeds idempotently; a visible row means permission was denied.
    const { data: still, error: checkError } = await supabase.from("todos").select("id").eq("id", id).maybeSingle();
    if (checkError || still) throw new Error("Couldn't delete the todo.");
  }
  revalidatePath("/", "layout");
  return "/";
}

export async function deleteBoardMutation(id: string, { supabase }: Actor) {
  if (!isBoardId(id)) throw new Error("That isn't a board.");
  const { error } = await supabase.rpc("delete_board", { p_board_id: id });
  if (error) throw new Error("Couldn't delete the board.");
  revalidatePath("/", "layout");
  return "/";
}

/** What happens to the deleter's own cards on the shared board: left with no board, or put on Focus or a board of theirs, or deleted. */
export const DELETE_CHOICES = ["unsorted", "focus", "board", "delete"] as const;
export type DeleteChoice = (typeof DELETE_CHOICES)[number];

export async function deleteSharedBoardMutation(id: string, choice: DeleteChoice, toBoard: string | null, { supabase }: Actor) {
  if (!isBoardId(id) || !DELETE_CHOICES.includes(choice) || (choice === "board" ? !isBoardId(toBoard) : toBoard !== null)) throw new Error("Invalid board.");
  const { error } = await supabase.rpc("delete_shared_board", { p_board_id: id, p_choice: choice, p_to_board: toBoard });
  if (error) throw new Error("Couldn't delete the board.");
  revalidatePath("/", "layout");
  return "/";
}
