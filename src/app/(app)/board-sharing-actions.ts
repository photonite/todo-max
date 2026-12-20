"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { isBoardId } from "@/lib/todos/boards";
import { inviteBoardMemberMutation, setBoardSharingMutation, shareBoardMutation, updateSharedBoardMutation, validateSharedBoardChange } from "@/lib/todos/shared-board-mutations";
import { acceptBoardInvitationMutation, acceptTodoInvitationMutation, declineInvitationMutation } from "@/lib/todos/invitation-response-mutations";
import { replaceBoardLinkMutation, turnOffBoardLinkMutation } from "@/lib/todos/share-link-mutations";
import { deleteSharedBoardMutation } from "@/lib/todos/departure-mutations";
import { leaveBoardMutation, removeBoardMemberMutation, setBoardMemberRoleMutation, withdrawBoardInviteMutation } from "@/lib/todos/member-mutations";

export async function shareBoard(boardId: string) {
  if (!isBoardId(boardId)) throw new Error("Invalid board.");
  return shareBoardMutation(boardId, await requireUser());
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
  return setBoardSharingMutation(boardId, change, await requireUser());
}

export async function updateSharedBoard(boardId: string, change: { name?: string; color?: string; surface?: string; tint?: string }) {
  validateSharedBoardChange(boardId, change);
  return updateSharedBoardMutation(boardId, change, await requireUser());
}

export async function deleteSharedBoard(boardId: string) {
  if (!isBoardId(boardId)) throw new Error("Invalid board.");
  redirect(await deleteSharedBoardMutation(boardId, await requireUser()));
}

export async function inviteBoardMember(boardId: string, email: string) {
  if (!isBoardId(boardId) || !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email.trim())) {
    return { status: "invalid" as const };
  }
  return inviteBoardMemberMutation(boardId, email, await requireUser());
}

export async function replaceBoardLink(boardId: string) {
  if (!isBoardId(boardId)) throw new Error("Invalid board.");
  return replaceBoardLinkMutation(boardId, await requireUser());
}

export async function turnOffBoardLink(boardId: string) {
  if (!isBoardId(boardId)) throw new Error("Invalid board.");
  return turnOffBoardLinkMutation(boardId, await requireUser());
}

export async function withdrawBoardInvite(inviteId: string) {
  if (!isBoardId(inviteId)) throw new Error("Invalid invitation.");
  return withdrawBoardInviteMutation(inviteId, await requireUser());
}

export async function removeBoardMember(boardId: string, userId: string) {
  if (!isBoardId(boardId) || !isBoardId(userId)) throw new Error("Invalid board or member.");
  return removeBoardMemberMutation(boardId, userId, await requireUser());
}

export async function leaveBoard(boardId: string) {
  if (!isBoardId(boardId)) throw new Error("Invalid board.");
  return leaveBoardMutation(boardId, await requireUser());
}

export async function setBoardMemberRole(boardId: string, userId: string, role: "member" | "admin") {
  if (!isBoardId(boardId) || !isBoardId(userId) || (role !== "member" && role !== "admin")) {
    throw new Error("Invalid board, member, or role.");
  }
  return setBoardMemberRoleMutation(boardId, userId, role, await requireUser());
}

/** Joining a board from the invitation notification. */
export async function acceptBoardInvitation(inviteId: string) {
  if (!isBoardId(inviteId)) throw new Error("Invalid invitation.");
  redirect(await acceptBoardInvitationMutation(inviteId, await requireUser()));
}

/** Accepting a todo from the invitation notification. */
export async function acceptTodoInvitation(inviteId: string) {
  if (!isBoardId(inviteId)) throw new Error("Invalid invitation.");
  redirect(await acceptTodoInvitationMutation(inviteId, await requireUser()));
}

/** Turning down an invitation from its notification. */
export async function declineInvitation(kind: "board" | "todo", inviteId: string) {
  if (!isBoardId(inviteId)) throw new Error("Invalid invitation.");
  return declineInvitationMutation(kind, inviteId, await requireUser());
}
