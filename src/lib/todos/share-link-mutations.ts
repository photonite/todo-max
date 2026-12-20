import { revalidatePath } from "next/cache";
import type { requireUser } from "@/lib/auth";
import { hashToken, newToken } from "@/lib/sharing/token";
import { isBoardId } from "./boards";

type Actor = Awaited<ReturnType<typeof requireUser>>;

export async function replaceTodoLinkMutation(id: string, { supabase }: Actor) {
  const token = newToken();
  const { error } = await supabase.rpc("replace_todo_link", { p_todo_id: id, p_token_hash: hashToken(token) });
  if (error) throw new Error("Couldn't create the link.");
  revalidatePath("/", "layout");
  return `/s/${token}`;
}

export async function turnOffTodoLinkMutation(id: string, { supabase }: Actor) {
  const { error } = await supabase.rpc("turn_off_todo_link", { p_todo_id: id });
  if (error) throw new Error("Couldn't turn off the link.");
  revalidatePath("/", "layout");
}

export async function replaceBoardLinkMutation(id: string, { supabase }: Actor) {
  if (!isBoardId(id)) throw new Error("Invalid board.");
  const token = newToken();
  const { error } = await supabase.rpc("replace_board_link", { p_board_id: id, p_token_hash: hashToken(token) });
  if (error) throw new Error("Couldn't create the board invitation link.");
  revalidatePath("/", "layout");
  return `/board-invite/${token}`;
}

export async function turnOffBoardLinkMutation(id: string, { supabase }: Actor) {
  if (!isBoardId(id)) throw new Error("Invalid board.");
  const { error } = await supabase.rpc("turn_off_board_link", { p_board_id: id });
  if (error) throw new Error("Couldn't turn off the board invitation link.");
  revalidatePath("/", "layout");
}
