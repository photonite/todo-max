"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { endLocalSession } from "@/lib/auth-transition";
import { isLocale, LOCALE_COOKIE } from "@/i18n/locales";
import type { InviteEmailOutcome } from "@/lib/sharing/invite-email";
import { createTodoMutation } from "@/lib/todos/create-mutation";
import { updateDescriptionMutation, updateTodoMutation } from "@/lib/todos/edit-mutations";
import { addBoardMutation, recolorBoardMutation, renameBoardMutation, saveSort, setBoardSortMutation, setBoardSurfaceMutation, setBoardTintMutation, setDropPinsMutation } from "@/lib/todos/board-mutations";
import { addAttachmentMutation, addCommentMutation, addSubtaskMutation, deleteCommentMutation, deleteSubtaskMutation, editCommentMutation, removeAttachmentMutation, setKindMutation, setStatusMutation, undoCompleteMutation } from "@/lib/todos/activity-mutations";
import { inviteAndAssignMutation, invitePeopleMutation, setAssignedMutation, setInviteAssignedMutation } from "@/lib/todos/invite-mutations";
import { acceptShareMutation, rejectShareMutation } from "@/lib/todos/invitation-response-mutations";
import { replaceTodoLinkMutation, turnOffTodoLinkMutation } from "@/lib/todos/share-link-mutations";
import { deleteBoardMutation, deleteTodoMutation, leaveTodoMutation } from "@/lib/todos/departure-mutations";
import { setFrameMutation, setLookMutation, setSizeMutation, sharedFor } from "@/lib/todos/look-mutations";
import { removeMemberMutation, withdrawInviteMutation } from "@/lib/todos/member-mutations";
import { removeSuggestionMutation, saveLocaleMutation } from "@/lib/todos/account-preference-mutations";
import { isBoardId } from "@/lib/todos/boards";
import type { Status } from "@/lib/todos/view";

export type FormState = {
  error?: string;
  uncertain?: boolean;
  saved?: number;
  values?: { title: string; description: string; dueDate: string; color?: string; paper?: string };
  /** Set when someone else changed the description first: what it says now. */
  conflict?: { version: number; description: string };
};

export async function createTodo(_: FormState, form: FormData): Promise<FormState> {
  return createTodoMutation(form, await requireUser(), await getTranslations("errors"));
}

/** Errors are returned rather than thrown, so the input can keep what was typed. */
export async function addSubtask(parentId: string, title: string, kind: string = "todo"): Promise<{ error?: string }> {
  return addSubtaskMutation(parentId, title, kind, await requireUser(), await getTranslations("errors"));
}

/** A todo becomes a note, losing its status, due date and assignees, or a note becomes an open todo. */
export async function setKind(id: string, kind: string) {
  return setKindMutation(id, kind, await requireUser());
}

export async function setAssigned(id: string, userId: string, assigned: boolean) {
  return setAssignedMutation(id, userId, assigned, await requireUser());
}

export async function updateTodo(id: string, _: FormState, form: FormData): Promise<FormState> {
  return updateTodoMutation(id, form, await requireUser(), await getTranslations("errors"));
}

export async function updateDescription(id: string, _: FormState, form: FormData): Promise<FormState> {
  return updateDescriptionMutation(id, form, await requireUser(), await getTranslations("errors"));
}

/** Changes how the note looks. RLS and the column guard limit this to the owner. */
export async function setLook(id: string, look: { color: string } | { paper: string }) {
  return setLookMutation(id, look, await requireUser());
}

/** Sets or clears the caller's own frame around a todo's note. RLS limits it to todos they can see. */
export async function setFrame(id: string, frame: string | null, board: string | null = null) {
  return setFrameMutation(id, frame, board, await requireUser());
}

/** Sets how big a todo's note is on the caller's own board. Null is the normal size. */
export async function setSize(id: string, size: string | null, board: string | null = null) {
  return setSizeMutation(id, size, board, await requireUser());
}

export async function setStatus(id: string, status: Status) {
  return setStatusMutation(id, status, await requireUser());
}

/** Takes back a completion the caller just made. False if it no longer can be. */
export async function undoComplete(id: string) {
  return undoCompleteMutation(id, await requireUser());
}

export type InviteResult =
  | { email: string; status: "invalid" | "exists" | "member" | "error" }
  /** `outcome` is absent when the owner chose not to email the invitation. */
  | { email: string; status: "created"; path: string; outcome?: InviteEmailOutcome; assigned?: boolean };
export type InviteState = { error?: string; results?: InviteResult[] };

export async function invitePeople(id: string, _: InviteState, form: FormData): Promise<InviteState> {
  return invitePeopleMutation(id, form, await requireUser(), await getTranslations("errors"));
}

/** Turns the invite link on, or replaces it. Returns the new path, which is not stored. */
export async function replaceLink(id: string) {
  return replaceTodoLinkMutation(id, await requireUser());
}

export async function turnOffLink(id: string) {
  return turnOffTodoLinkMutation(id, await requireUser());
}

export async function withdrawInvite(inviteId: string) {
  return withdrawInviteMutation(inviteId, await requireUser());
}

export async function removeMember(id: string, userId: string) {
  return removeMemberMutation(id, userId, await requireUser());
}

export async function leaveTodo(id: string) {
  redirect(await leaveTodoMutation(id, await requireUser()));
}

export async function removeSuggestion(canonical: string) {
  return removeSuggestionMutation(canonical, await requireUser());
}

export async function acceptShare(token: string) {
  redirect(await acceptShareMutation(token, await requireUser()));
}

export async function rejectShare(token: string) {
  redirect(await rejectShareMutation(token, await requireUser()));
}

export async function switchAccount(token: string) {
  await endLocalSession();
  redirect(`/s/${encodeURIComponent(token)}`);
}

export async function deleteTodo(id: string) {
  redirect(await deleteTodoMutation(id, await requireUser()));
}

/** Errors are returned rather than thrown, so the input can keep what was typed. */
export async function addAttachment(todoId: string, name: string, address: string): Promise<{ error?: string }> {
  return addAttachmentMutation(todoId, name, address, await requireUser(), await getTranslations("errors"));
}

export async function removeAttachment(id: string) {
  return removeAttachmentMutation(id, await requireUser());
}

export async function setInviteAssigned(id: string, inviteId: string, assigned: boolean) {
  return setInviteAssignedMutation(id, inviteId, assigned, await requireUser());
}

/** Invites an address to the todo and assigns it to them, in one step. */
export async function inviteAndAssign(id: string, email: string): Promise<{ error?: string; message?: string; path?: string }> {
  return inviteAndAssignMutation(id, email, await requireUser(), await getTranslations("errors"));
}

/** Deletes a todo from a list it is shown in, so unlike `deleteTodo` the caller stays where they are. */
export async function deleteSubtask(id: string) {
  return deleteSubtaskMutation(id, await requireUser());
}

export async function setPinned(id: string, pinned: boolean, board: string | null = null) {
  const { supabase, user } = await requireUser();
  if (await sharedFor(supabase, board, "order")) {
    const shared = await supabase.rpc("set_shared_pin", { p_board_id: board!, p_todo_id: id, p_pinned: pinned });
    if (shared.error) throw new Error("Couldn't update the pin.");
    revalidatePath("/", "layout");
    return;
  }
  const { error } = pinned
    ? await supabase
        .from("todo_pins")
        .upsert({ user_id: user.id, todo_id: id }, { onConflict: "user_id,todo_id", ignoreDuplicates: true })
    : await supabase.from("todo_pins").delete().eq("user_id", user.id).eq("todo_id", id);
  if (error) throw new Error("Couldn't update the pin.");
  // In a custom order a note pinned joins the end of the pinned ones, and a note unpinned goes back to not being arranged.
  if (pinned) {
    // Past the last position there is, which is the end of the pinned notes that are arranged.
    const last = await supabase.from("todo_positions").select("position").order("position", { ascending: false }).limit(1).maybeSingle();
    await supabase.from("todo_positions").upsert({ user_id: user.id, todo_id: id, position: (last.data?.position ?? 0) + 1024 }, { onConflict: "user_id,todo_id" });
  } else {
    await supabase.from("todo_positions").delete().eq("user_id", user.id).eq("todo_id", id);
  }
  revalidatePath("/", "layout");
}

/** The language a person chose. It is kept on their settings, so it follows them to every device, and in a cookie so the next page already knows it. */
export async function setLocale(locale: string) {
  await saveLocaleMutation(locale, await requireUser());
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}

/** Remembers on this device the language saved on the person's settings. */
export async function rememberLocale(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}

/** How the viewer sorts their board. Choosing custom shows the arrangement they made, which sorting another way never touches. */
export async function setBoardSort(sort: string, board: string | null = null, guest = false) {
  return setBoardSortMutation(sort, board, guest, await requireUser());
}

const MOST_NOTES = 2000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What dropping a note across the pinned line does: nothing, or pin and unpin it. */
export async function setDropPins(mode: string) {
  return setDropPinsMutation(mode, await requireUser());
}

/**
 * Saves the order the viewer arranged their notes in, and shows the board that way. Pinned notes stay first.
 * `change` is a note that was dropped across the pinned line and is pinned or unpinned by it.
 */
export async function arrangeNotes(ids: string[], change?: { id: string; pinned: boolean }, board: string | null = null, guest = false) {
  const { supabase, user } = await requireUser();
  if (!Array.isArray(ids) || !ids.length || ids.length > MOST_NOTES || new Set(ids).size !== ids.length || ids.some((id) => typeof id !== "string" || !UUID.test(id))) {
    throw new Error("Couldn't save that order.");
  }
  if (await sharedFor(supabase, board, "order")) {
    if (change && !ids.includes(change.id)) throw new Error("Couldn't save that order.");
    const [saved, chosen] = await Promise.all([
      supabase.rpc("arrange_shared_cards", { p_board_id: board!, p_ids: ids, p_change_id: change?.id as string, p_change_pinned: change?.pinned as boolean }),
      saveSort(supabase, user.id, board, "custom", guest),
    ]);
    if (saved.error || chosen.error) throw new Error("Couldn't save that order.");
    revalidatePath("/", "layout");
    return;
  }
  if (change) {
    if (!ids.includes(change.id)) throw new Error("Couldn't save that order.");
    const { error } = change.pinned
      ? await supabase.from("todo_pins").upsert({ user_id: user.id, todo_id: change.id }, { onConflict: "user_id,todo_id", ignoreDuplicates: true })
      : await supabase.from("todo_pins").delete().eq("user_id", user.id).eq("todo_id", change.id);
    if (error) throw new Error("Couldn't save that order.");
  }
  const pins = await supabase.from("todo_pins").select("todo_id").in("todo_id", ids);
  if (pins.error) throw new Error("Couldn't save that order.");
  const pinned = new Set((pins.data ?? []).map((p) => p.todo_id));
  const ordered = [...ids.filter((id) => pinned.has(id)), ...ids.filter((id) => !pinned.has(id))];
  const rows = ordered.map((todo_id, i) => ({ user_id: user.id, todo_id, position: i * 1024 }));
  const [saved, chosen] = await Promise.all([
    supabase.from("todo_positions").upsert(rows, { onConflict: "user_id,todo_id" }),
    saveSort(supabase, user.id, board, "custom", guest),
  ]);
  if (saved.error || chosen.error) throw new Error("Couldn't save that order.");
  revalidatePath("/", "layout");
}

export async function markAllNotificationsRead() {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) throw new Error("Couldn't update the notifications.");
  revalidatePath("/", "layout");
}

export type CommentResult = { error?: string; uncertain?: boolean };

/** Errors are returned rather than thrown, so the input can keep what was typed. */
export async function addComment(todoId: string, body: string): Promise<CommentResult> {
  return addCommentMutation(todoId, body, await requireUser(), await getTranslations("errors"));
}

export async function editComment(id: number, body: string): Promise<CommentResult> {
  return editCommentMutation(id, body, await requireUser(), await getTranslations("errors"));
}

export async function deleteComment(id: number): Promise<CommentResult> {
  return deleteCommentMutation(id, await requireUser(), await getTranslations("errors"));
}

/** Called while the todo is on screen: its comment notification counts as read. */
export async function markCommentsRead(todoId: string) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("mark_comments_read", { p_todo_id: todoId });
  if (!error && data) revalidatePath("/", "layout");
}

export async function signOut() {
  await endLocalSession();
  redirect("/login");
}

/** Adds a board with a color the person's other boards do not have yet, and says where it is. */
export async function addBoard(name: string, style?: { color?: string; surface?: string; tint?: string }): Promise<{ error?: string; id?: string }> {
  return addBoardMutation(name, style, await requireUser(), await getTranslations("errors"), await getTranslations("boards"));
}

/** Renames a board. The default board is `null`: its name is kept on the person's preferences. */
export async function renameBoard(board: string | null, name: string): Promise<{ error?: string }> {
  return renameBoardMutation(board, name, await requireUser(), await getTranslations("errors"), await getTranslations("boards"));
}

export async function recolorBoard(board: string | null, color: string) {
  return recolorBoardMutation(board, color, await requireUser());
}

/** A board's surface, the backdrop behind its notes. The default board's is kept on the person's preferences. */
export async function setBoardSurface(board: string | null, surface: string) {
  return setBoardSurfaceMutation(board, surface, await requireUser());
}

/** The color of a board's surface, chosen apart from its pattern. */
export async function setBoardTint(board: string | null, tint: string) {
  return setBoardTintMutation(board, tint, await requireUser());
}

/** Saves the order of the person's own boards, given as their ids from first to last. The default board is always first. */
export async function arrangeBoards(ids: string[]) {
  const { supabase, user } = await requireUser();
  if (!Array.isArray(ids) || ids.length > 64 || !ids.every(isBoardId) || new Set(ids).size !== ids.length) throw new Error("That isn't a board.");
  const { data, error } = await supabase.from("boards").select("id");
  // Only boards that are the person's own can be put in order, and all of them must be named.
  if (error || data.length !== ids.length || !data.every((b) => ids.includes(b.id))) throw new Error("Couldn't move the board.");
  const results = await Promise.all(ids.map((id, i) => supabase.from("boards").update({ position: i + 1 }).eq("id", id).eq("user_id", user.id)));
  if (results.some((r) => r.error)) throw new Error("Couldn't move the board.");
  revalidatePath("/", "layout");
}

/** Deletes a board. Its todos go back to the default board, because they lose their place on it. */
export async function deleteBoard(board: string) {
  redirect(await deleteBoardMutation(board, await requireUser()));
}

/** Puts a todo on one of the person's boards, or back on the default one (`null`). Nobody else's boards change. */
export async function moveTodoToBoard(todoId: string, board: string | null) {
  const { supabase, user } = await requireUser();
  if (!isBoardId(todoId) || (board !== null && !isBoardId(board))) throw new Error("That isn't a board.");
  const { error } =
    board === null
      ? await supabase.from("todo_boards").delete().eq("user_id", user.id).eq("todo_id", todoId)
      : await supabase.from("todo_boards").upsert({ user_id: user.id, todo_id: todoId, board_id: board }, { onConflict: "user_id,todo_id" });
  if (error) throw new Error("Couldn't move the todo.");
  revalidatePath("/", "layout");
}
