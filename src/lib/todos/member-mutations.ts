import { revalidatePath } from "next/cache";
import type { requireUser } from "@/lib/auth";
import { isBoardId } from "./boards";

type Actor = Awaited<ReturnType<typeof requireUser>>;

export async function withdrawInviteMutation(id: string, { supabase }: Actor) {
  const { error } = await supabase.rpc("withdraw_invite", { p_invite_id: id });
  if (error) throw new Error("Couldn't cancel the invite.");
  revalidatePath("/", "layout");
}

export async function removeMemberMutation(id: string, userId: string, { supabase }: Actor) {
  const { error } = await supabase.rpc("remove_member", { p_todo_id: id, p_user_id: userId });
  if (error) throw new Error("Couldn't remove that person.");
  revalidatePath("/", "layout");
}

export async function withdrawBoardInviteMutation(id: string, { supabase }: Actor) {
  if (!isBoardId(id)) throw new Error("Invalid invitation.");
  const { error } = await supabase.rpc("withdraw_board_invite", { p_invite_id: id });
  if (error) throw new Error("Couldn't withdraw the board invitation.");
  revalidatePath("/", "layout");
}

export async function removeBoardMemberMutation(id: string, userId: string, { supabase }: Actor) {
  if (!isBoardId(id) || !isBoardId(userId)) throw new Error("Invalid board or member.");
  const { error } = await supabase.rpc("remove_board_member", { p_board_id: id, p_user_id: userId });
  if (error) throw new Error("Couldn't remove the board member.");
  revalidatePath("/", "layout");
}

export async function leaveBoardMutation(id: string, { supabase }: Actor) {
  if (!isBoardId(id)) throw new Error("Invalid board.");
  const { error } = await supabase.rpc("leave_board", { p_board_id: id });
  if (error) throw new Error("Couldn't leave the board.");
  revalidatePath("/", "layout");
}

export async function setBoardMemberRoleMutation(id: string, userId: string, role: "member" | "admin", { supabase }: Actor) {
  if (!isBoardId(id) || !isBoardId(userId) || (role !== "member" && role !== "admin")) throw new Error("Invalid board, member, or role.");
  const { error } = await supabase.rpc("set_board_member_role", { p_board_id: id, p_user_id: userId, p_role: role });
  if (error) throw new Error("Couldn't change the board member's role.");
  revalidatePath("/", "layout");
}
