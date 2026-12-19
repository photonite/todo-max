"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { sendBoardInviteEmail } from "@/lib/sharing/board-invite-email";
import { hashToken, newToken } from "@/lib/sharing/token";
import { isBoardId, isSurface, isTint, nameLength, BOARD_NAME_MAX } from "@/lib/todos/boards";
import { isColor } from "@/lib/todos/notes";

export async function shareBoard(boardId: string) {
  if (!isBoardId(boardId)) throw new Error("Invalid board.");
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("share_board", { p_board_id: boardId });
  if (error) throw new Error("Couldn't share the board.");
  revalidatePath("/", "layout");
}

export async function addBoardCard(boardId: string, todoId: string) {
  if (!isBoardId(boardId) || !isBoardId(todoId)) throw new Error("Invalid board or card.");
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("add_board_card", { p_board_id: boardId, p_todo_id: todoId });
  if (error) throw new Error("Couldn't add the card to the board.");
  revalidatePath("/", "layout");
}

export async function removeBoardCard(boardId: string, todoId: string) {
  if (!isBoardId(boardId) || !isBoardId(todoId)) throw new Error("Invalid board or card.");
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("remove_board_card", { p_board_id: boardId, p_todo_id: todoId });
  if (error) throw new Error("Couldn't remove the card from the board.");
  revalidatePath("/", "layout");
}

/** Whether the members of a shared board keep its note order, and its frames and sizes, together. Owners and admins only. */
export async function setBoardSharing(boardId: string, change: { order?: boolean; styling?: boolean }) {
  if (!isBoardId(boardId) || (change.order !== undefined && typeof change.order !== "boolean") || (change.styling !== undefined && typeof change.styling !== "boolean")) throw new Error("Invalid board settings.");
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("set_board_sharing", { p_board_id: boardId, p_share_order: change.order as boolean, p_share_styling: change.styling as boolean });
  if (error) throw new Error("Couldn't change the board.");
  revalidatePath("/", "layout");
}

export async function updateSharedBoard(boardId: string, change: { name?: string; color?: string; surface?: string; tint?: string }) {
  if (!isBoardId(boardId)
    || (change.name !== undefined && (!change.name.trim() || nameLength(change.name.trim()) > BOARD_NAME_MAX))
    || (change.color !== undefined && !isColor(change.color))
    || (change.surface !== undefined && !isSurface(change.surface))
    || (change.tint !== undefined && !isTint(change.tint))) throw new Error("Invalid board settings.");
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("update_shared_board", {
    p_board_id: boardId, p_name: change.name?.trim() ?? null, p_color: change.color ?? null,
    p_surface: change.surface ?? null, p_tint: change.tint ?? null,
  });
  if (error) throw new Error("Couldn't change the board.");
  revalidatePath("/", "layout");
}

export async function deleteSharedBoard(boardId: string) {
  if (!isBoardId(boardId)) throw new Error("Invalid board.");
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("delete_shared_board", { p_board_id: boardId });
  if (error) throw new Error("Couldn't delete the board.");
  revalidatePath("/", "layout");
  redirect("/");
}

export async function inviteBoardMember(boardId: string, email: string) {
  if (!isBoardId(boardId) || !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email.trim())) {
    return { status: "invalid" as const };
  }
  const { supabase } = await requireUser();
  const token = newToken();
  const { data, error } = await supabase.rpc("invite_to_board", {
    p_board_id: boardId,
    p_email: email.trim(),
    p_token_hash: hashToken(token),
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

export async function replaceBoardLink(boardId: string) {
  if (!isBoardId(boardId)) throw new Error("Invalid board.");
  const { supabase } = await requireUser();
  const token = newToken();
  const { error } = await supabase.rpc("replace_board_link", {
    p_board_id: boardId,
    p_token_hash: hashToken(token),
  });
  if (error) throw new Error("Couldn't create the board invitation link.");
  revalidatePath("/", "layout");
  return `/board-invite/${token}`;
}

export async function turnOffBoardLink(boardId: string) {
  if (!isBoardId(boardId)) throw new Error("Invalid board.");
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("turn_off_board_link", { p_board_id: boardId });
  if (error) throw new Error("Couldn't turn off the board invitation link.");
  revalidatePath("/", "layout");
}

export async function withdrawBoardInvite(inviteId: string) {
  if (!isBoardId(inviteId)) throw new Error("Invalid invitation.");
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("withdraw_board_invite", { p_invite_id: inviteId });
  if (error) throw new Error("Couldn't withdraw the board invitation.");
  revalidatePath("/", "layout");
}

export async function removeBoardMember(boardId: string, userId: string) {
  if (!isBoardId(boardId) || !isBoardId(userId)) throw new Error("Invalid board or member.");
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("remove_board_member", { p_board_id: boardId, p_user_id: userId });
  if (error) throw new Error("Couldn't remove the board member.");
  revalidatePath("/", "layout");
}

export async function leaveBoard(boardId: string) {
  if (!isBoardId(boardId)) throw new Error("Invalid board.");
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("leave_board", { p_board_id: boardId });
  if (error) throw new Error("Couldn't leave the board.");
  revalidatePath("/", "layout");
}

export async function setBoardMemberRole(boardId: string, userId: string, role: "member" | "admin") {
  if (!isBoardId(boardId) || !isBoardId(userId) || (role !== "member" && role !== "admin")) {
    throw new Error("Invalid board, member, or role.");
  }
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("set_board_member_role", {
    p_board_id: boardId, p_user_id: userId, p_role: role,
  });
  if (error) throw new Error("Couldn't change the board member's role.");
  revalidatePath("/", "layout");
}

/** Joining a board from the invitation notification. */
export async function acceptBoardInvitation(inviteId: string) {
  if (!isBoardId(inviteId)) throw new Error("Invalid invitation.");
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("accept_board_invite", { p_invite_id: inviteId });
  if (error || !isBoardId(data)) throw new Error("Couldn't accept the board invitation.");
  revalidatePath("/", "layout");
  redirect(`/b/${data}?joined=1`);
}

/** Accepting a todo from the invitation notification. */
export async function acceptTodoInvitation(inviteId: string) {
  if (!isBoardId(inviteId)) throw new Error("Invalid invitation.");
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("accept_todo_invite", { p_invite_id: inviteId });
  if (error || !isBoardId(data)) throw new Error("Couldn't accept the invitation.");
  revalidatePath("/", "layout");
  redirect(`/t/${data}`);
}

/** Turning down an invitation from its notification. */
export async function declineInvitation(kind: "board" | "todo", inviteId: string) {
  if (!isBoardId(inviteId)) throw new Error("Invalid invitation.");
  const { supabase } = await requireUser();
  const { data, error } = kind === "board"
    ? await supabase.rpc("decline_board_invite", { p_invite_id: inviteId })
    : await supabase.rpc("decline_todo_invite", { p_invite_id: inviteId });
  if (error || !data) throw new Error("Couldn't decline the invitation.");
  revalidatePath("/", "layout");
}
