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

export async function deleteBoardMutation(id: string, { supabase, user }: Actor) {
  if (!isBoardId(id)) throw new Error("That isn't a board.");
  const { data, error } = await supabase.from("boards").delete().eq("id", id).eq("user_id", user.id).select("id");
  if (error || !data?.length) throw new Error("Couldn't delete the board.");
  revalidatePath("/", "layout");
  return "/";
}

export async function deleteSharedBoardMutation(id: string, { supabase }: Actor) {
  if (!isBoardId(id)) throw new Error("Invalid board.");
  const { error } = await supabase.rpc("delete_shared_board", { p_board_id: id });
  if (error) throw new Error("Couldn't delete the board.");
  revalidatePath("/", "layout");
  return "/";
}
