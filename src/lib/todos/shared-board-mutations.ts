import { revalidatePath } from "next/cache";
import type { requireUser } from "@/lib/auth";
import { sendBoardInviteEmail } from "@/lib/sharing/board-invite-email";
import { hashToken, newToken } from "@/lib/sharing/token";
import { BOARD_NAME_MAX, isBoardId, isSurface, isTint, nameLength } from "./boards";
import { isColor } from "./notes";

type Actor = Awaited<ReturnType<typeof requireUser>>;

export async function shareBoardMutation(boardId: string, { supabase }: Actor) {
  if (!isBoardId(boardId)) throw new Error("Invalid board.");
  const { error } = await supabase.rpc("share_board", { p_board_id: boardId });
  if (error) throw new Error("Couldn't share the board.");
  revalidatePath("/", "layout");
}

export async function addBoardCardMutation(boardId: string, todoId: string, { supabase }: Actor) {
  if (!isBoardId(boardId) || !isBoardId(todoId)) throw new Error("Invalid board or card.");
  const { error } = await supabase.rpc("add_board_card", { p_board_id: boardId, p_todo_id: todoId });
  if (error) throw new Error("Couldn't add the card to the board.");
  revalidatePath("/", "layout");
}

export async function removeBoardCardMutation(boardId: string, todoId: string, { supabase }: Actor) {
  if (!isBoardId(boardId) || !isBoardId(todoId)) throw new Error("Invalid board or card.");
  const { error } = await supabase.rpc("remove_board_card", { p_board_id: boardId, p_todo_id: todoId });
  if (error) throw new Error("Couldn't remove the card from the board.");
  revalidatePath("/", "layout");
}

export async function setBoardSharingMutation(boardId: string, change: { order?: boolean; styling?: boolean }, { supabase }: Actor) {
  if (!isBoardId(boardId) || (change.order !== undefined && typeof change.order !== "boolean") || (change.styling !== undefined && typeof change.styling !== "boolean")) throw new Error("Invalid board settings.");
  const { error } = await supabase.rpc("set_board_sharing", { p_board_id: boardId, p_share_order: change.order as boolean, p_share_styling: change.styling as boolean });
  if (error) throw new Error("Couldn't change the board.");
  revalidatePath("/", "layout");
}

export function validateSharedBoardChange(boardId: string, change: { name?: string; color?: string; surface?: string; tint?: string }) {
  if (!isBoardId(boardId)
    || (change.name !== undefined && (!change.name.trim() || nameLength(change.name.trim()) > BOARD_NAME_MAX))
    || (change.color !== undefined && !isColor(change.color))
    || (change.surface !== undefined && !isSurface(change.surface))
    || (change.tint !== undefined && !isTint(change.tint))) throw new Error("Invalid board settings.");
}

export async function updateSharedBoardMutation(boardId: string, change: { name?: string; color?: string; surface?: string; tint?: string }, { supabase }: Actor) {
  validateSharedBoardChange(boardId, change);
  const { error } = await supabase.rpc("update_shared_board", {
    p_board_id: boardId, p_name: change.name?.trim() ?? null, p_color: change.color ?? null,
    p_surface: change.surface ?? null, p_tint: change.tint ?? null,
  });
  if (error) throw new Error("Couldn't change the board.");
  revalidatePath("/", "layout");
}

export async function inviteBoardMemberMutation(boardId: string, email: string, { supabase }: Actor) {
  if (!isBoardId(boardId) || !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email.trim())) {
    return { status: "invalid" as const };
  }
  const token = newToken();
  const { data, error } = await supabase.rpc("invite_to_board", {
    p_board_id: boardId, p_email: email.trim(), p_token_hash: hashToken(token),
  });
  if (error || !data || typeof data.status !== "string") {
    console.error("Could not invite a board member:", error?.message ?? "invalid response");
    return { status: "error" as const };
  }
  if (data.status === "member") return { status: "member" as const };
  if (data.status === "exists") return { status: "exists" as const };
  if (data.status !== "created" || !isBoardId(data.id)) {
    console.error("Could not invite a board member: invalid response");
    return { status: "error" as const };
  }
  const outcome = await sendBoardInviteEmail(supabase, data.id, token);
  revalidatePath("/", "layout");
  return { status: "created" as const, path: `/board-invite/${token}`, outcome };
}
