"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { isLocale, LOCALE_COOKIE } from "@/i18n/locales";
import { createClient } from "@/lib/supabase/server";
import { sendInviteEmail, type InviteEmailOutcome } from "@/lib/sharing/invite-email";
import { hashToken, newToken } from "@/lib/sharing/token";
import { hasDue, isKind, type Kind } from "@/lib/todos/kinds";
import { validateTodo } from "@/lib/todos/validation";
import { isColor, isFrame, isPaper, isSize, randomColor } from "@/lib/todos/notes";
import { isSort } from "@/lib/todos/order";
import { isBoardId, isSurface, isTint, nextColor, validateBoardName } from "@/lib/todos/boards";
import { COMMENT_MAX, isBlank } from "@/lib/todos/timeline";
import type { Status } from "@/lib/todos/view";

export type FormState = {
  error?: string;
  saved?: number;
  values?: { title: string; description: string; dueDate: string; color?: string; paper?: string };
  /** Set when someone else changed the description first: what it says now. */
  conflict?: { version: number; description: string };
};

/** A message for whoever is asking, in their language. */
async function msg(key: string, values?: Record<string, string | number>) {
  return (await getTranslations("errors"))(key, values);
}
const normalize = (s: string) => s.replace(/\r\n/g, "\n");
type Client = Awaited<ReturnType<typeof createClient>>;

async function conflictState(
  supabase: Client,
  id: string,
  values: NonNullable<FormState["values"]>,
): Promise<FormState> {
  const { data } = await supabase
    .from("todos")
    .select("description, description_version")
    .eq("id", id)
    .maybeSingle();
  if (!data) return { error: await msg("thisTodoIsNoLongerAvailableTo"), values };
  return {
    error: await msg("conflict"),
    values,
    conflict: { version: data.description_version, description: data.description ?? "" },
  };
}

const read = (form: FormData) => ({
  title: String(form.get("title") ?? ""),
  description: String(form.get("description") ?? ""),
  dueDate: String(form.get("dueDate") ?? ""),
  ...(form.has("color") && { color: String(form.get("color")) }),
  ...(form.has("paper") && { paper: String(form.get("paper")) }),
});

export async function createTodo(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const values = read(form);
  const result = validateTodo(values, await getTranslations("errors"));
  if (!result.ok) return { error: result.error, values };

  const frame = String(form.get("frame") ?? "");
  const board = String(form.get("board") ?? "");
  const size = String(form.get("size") ?? "");
  const asked = form.get("kind");
  const kind: Kind = isKind(asked) ? asked : "todo";
  if (form.get("sharedBoard") === "true") {
    if (!isBoardId(board)) return { error: await msg("couldnTSaveTheTodoPleaseTry"), values };
    const { error } = await supabase.rpc("create_board_card", {
      p_board_id: board, p_title: result.value.title, p_description: result.value.description,
      p_due_date: hasDue(kind) ? result.value.due_date : null,
      p_color: result.value.color ?? randomColor(), p_paper: result.value.paper ?? "plain",
      p_kind: kind, p_frame: isFrame(frame) ? frame : null, p_size: isSize(size) ? size : undefined,
    });
    if (error) return { error: await msg("couldnTSaveTheTodoPleaseTry"), values };
    revalidatePath("/", "layout");
    return { saved: Date.now() };
  }
  // A kind without a due date has none, whatever the form said.
  const { data, error } = await supabase.from("todos").insert({ ...result.value, ...(hasDue(kind) ? {} : { due_date: null }), kind, owner_id: user.id }).select("id").single();
  if (error) return { error: await msg("couldnTSaveTheTodoPleaseTry"), values };
  // The todo is saved either way: a frame or a board that didn't stick can be chosen again on it.
  if (isFrame(frame)) await supabase.from("todo_frames").insert({ user_id: user.id, todo_id: data.id, frame });
  if (isSize(size)) await supabase.from("todo_sizes").insert({ user_id: user.id, todo_id: data.id, size });
  if (isBoardId(board)) await supabase.from("todo_boards").insert({ user_id: user.id, todo_id: data.id, board_id: board });

  revalidatePath("/", "layout");
  return { saved: Date.now() };
}

/** Errors are returned rather than thrown, so the input can keep what was typed. */
export async function addSubtask(parentId: string, title: string, kind: string = "todo"): Promise<{ error?: string }> {
  const { supabase } = await requireUser();
  if (!isKind(kind)) return { error: await msg("couldnTAddTheSubtaskPleaseTry") };
  const result = validateTodo({ title, description: "", dueDate: "" }, await getTranslations("errors"));
  if (!result.ok) return { error: result.error };

  const { error } = await supabase.rpc("add_subtask", { p_parent_id: parentId, p_title: result.value.title, p_kind: kind });
  if (error) return { error: error.code === "23514" ? await msg("subtasksCanTGoAnyDeeperThan") : await msg("couldnTAddTheSubtaskPleaseTry") };
  revalidatePath("/", "layout");
  return {};
}

/** A todo becomes a note, losing its status, due date and assignees, or a note becomes an open todo. */
export async function setKind(id: string, kind: string) {
  const { supabase } = await requireUser();
  if (!isKind(kind)) throw new Error("Couldn't change what this is.");
  const { error } = await supabase.rpc("set_card_kind", { p_todo_id: id, p_kind: kind });
  if (error) throw new Error("Couldn't change what this is.");
  revalidatePath("/", "layout");
}

export async function setAssigned(id: string, userId: string, assigned: boolean) {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc(assigned ? "assign_todo" : "unassign_todo", { p_todo_id: id, p_user_id: userId });
  if (error) throw new Error("Couldn't change who this is for.");
  revalidatePath("/", "layout");
}

export async function updateTodo(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const values = read(form);
  const result = validateTodo(values, await getTranslations("errors"));
  if (!result.ok) return { error: result.error, values };

  // Only write the description if this editor changed it, and only over the version they saw.
  const descriptionChanged = normalize(values.description) !== normalize(String(form.get("baseDescription") ?? ""));
  const { description, ...rest } = result.value;
  let query = supabase
    .from("todos")
    .update(descriptionChanged ? { ...rest, description } : rest)
    .eq("id", id);
  if (descriptionChanged) query = query.eq("description_version", Number(form.get("baseVersion")));

  const { data, error } = await query.select("id");
  if (error) return { error: await msg("couldnTSaveTheTodoPleaseTry"), values };
  if (!data?.length)
    return descriptionChanged
      ? conflictState(supabase, id, values)
      : { error: await msg("couldnTSaveTheTodoPleaseTry"), values };

  revalidatePath("/", "layout");
  return { saved: Date.now() };
}

export async function updateDescription(id: string, _: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const values = { title: "", description: read(form).description, dueDate: "" };
  const result = validateTodo({ ...values, title: "unused" }, await getTranslations("errors"));
  if (!result.ok) return { error: result.error, values };

  const { data, error } = await supabase.rpc("set_todo_description", {
    p_todo_id: id,
    p_description: result.value.description ?? "",
    p_version: Number(form.get("baseVersion")),
  });
  if (error) return { error: await msg("couldnTSaveTheDescriptionPleaseTry"), values };
  if (!data) return conflictState(supabase, id, values);

  revalidatePath("/", "layout");
  return { saved: Date.now() };
}

/** Changes how the note looks. RLS and the column guard limit this to the owner. */
export async function setLook(id: string, look: { color: string } | { paper: string }) {
  const { supabase } = await requireUser();
  const value = "color" in look ? (isColor(look.color) ? { color: look.color } : null) : isPaper(look.paper) ? { paper: look.paper } : null;
  if (!value) throw new Error("Unknown color or paper.");
  const { data, error } = await supabase.from("todos").update(value).eq("id", id).select("id");
  if (error || !data?.length) throw new Error("Couldn't change the note.");
  revalidatePath("/", "layout");
}

/** True when the board is a shared one whose members keep this part of its presentation together. */
async function sharedFor(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], board: string | null, part: "order" | "styling") {
  if (!board || !UUID.test(board)) return false;
  const { data, error } = await supabase.rpc("get_shared_boards");
  if (error) throw new Error("Couldn't load the board.");
  const row = (data ?? []).find((b: { id: string }) => b.id === board) as { share_order: boolean; share_styling: boolean } | undefined;
  if (row) return part === "order" ? row.share_order : row.share_styling;
  // The owner's own shared board is not in the list above for them if they are not a member row; read it directly.
  const own = await supabase.from("boards").select("share_order, share_styling, is_shared").eq("id", board).maybeSingle();
  return own.data?.is_shared ? (part === "order" ? own.data.share_order : own.data.share_styling) : false;
}

/** Sets or clears the caller's own frame around a todo's note. RLS limits it to todos they can see. */
export async function setFrame(id: string, frame: string | null, board: string | null = null) {
  const { supabase, user } = await requireUser();
  if (frame !== null && !isFrame(frame)) throw new Error("Unknown frame.");
  if (await sharedFor(supabase, board, "styling")) {
    const shared = await supabase.rpc("set_shared_frame", { p_board_id: board!, p_todo_id: id, p_frame: frame as string });
    if (shared.error) throw new Error("Couldn't change the frame.");
    revalidatePath("/", "layout");
    return;
  }
  const { error } = frame
    ? await supabase.from("todo_frames").upsert({ user_id: user.id, todo_id: id, frame })
    : await supabase.from("todo_frames").delete().eq("todo_id", id);
  if (error) throw new Error("Couldn't change the frame.");
  revalidatePath("/", "layout");
}

/** Sets how big a todo's note is on the caller's own board. Null is the normal size. */
export async function setSize(id: string, size: string | null, board: string | null = null) {
  const { supabase, user } = await requireUser();
  if (size !== null && !isSize(size)) throw new Error("Unknown size.");
  if (await sharedFor(supabase, board, "styling")) {
    const shared = await supabase.rpc("set_shared_size", { p_board_id: board!, p_todo_id: id, p_size: size as string });
    if (shared.error) throw new Error("Couldn't change the size.");
    revalidatePath("/", "layout");
    return;
  }
  const { error } = size
    ? await supabase.from("todo_sizes").upsert({ user_id: user.id, todo_id: id, size })
    : await supabase.from("todo_sizes").delete().eq("todo_id", id);
  if (error) throw new Error("Couldn't change the size.");
  revalidatePath("/", "layout");
}

export async function setStatus(id: string, status: Status) {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("set_todo_status", { p_todo_id: id, p_status: status });
  if (error) throw new Error("Couldn't update the todo.");
  revalidatePath("/", "layout");
}

/** Takes back a completion the caller just made. False if it no longer can be. */
export async function undoComplete(id: string) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("undo_complete", { p_todo_id: id });
  if (error) throw new Error("Couldn't undo that.");
  revalidatePath("/", "layout");
  return data === true;
}

export type InviteResult =
  | { email: string; status: "invalid" | "exists" | "member" | "error" }
  /** `outcome` is absent when the owner chose not to email the invitation. */
  | { email: string; status: "created"; path: string; outcome?: InviteEmailOutcome; assigned?: boolean };
export type InviteState = { error?: string; results?: InviteResult[] };

export async function invitePeople(id: string, _: InviteState, form: FormData): Promise<InviteState> {
  const { supabase } = await requireUser();
  const emails = [...new Set(
    form.getAll("email").flatMap((v) => String(v).split(/[,;]/)).map((v) => v.trim()).filter(Boolean),
  )];
  if (!emails.length) return { error: await msg("enterAnEmailAddress") };

  const results: InviteResult[] = [];
  for (const email of emails) {
    if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email)) {
      results.push({ email, status: "invalid" });
      continue;
    }
    const token = newToken();
    const { data, error } = await supabase.rpc("invite_to_todo", {
      p_todo_id: id,
      p_email: email,
      p_token_hash: hashToken(token),
    });
    if (error) {
      results.push({ email, status: "error" });
    } else if (data.status !== "created") {
      results.push({ email, status: data.status });
    } else {
      // Before the email, so that it can say the todo is for them.
      const assigned = form.get("assign") === "on"
        ? !(await supabase.rpc("set_invite_assigned", { p_todo_id: id, p_invite_id: data.id, p_assigned: true })).error
        : undefined;
      // One at a time: each send is claimed against the daily limit separately.
      const outcome = form.get("notify") === "on" ? await sendInviteEmail(supabase, data.id, token) : undefined;
      results.push({ email, status: "created", path: `/s/${token}`, ...(outcome && { outcome }), ...(assigned !== undefined && { assigned }) });
    }
  }
  revalidatePath("/", "layout");
  return { results };
}

/** Turns the invite link on, or replaces it. Returns the new path, which is not stored. */
export async function replaceLink(id: string) {
  const { supabase } = await requireUser();
  const token = newToken();
  const { error } = await supabase.rpc("replace_todo_link", { p_todo_id: id, p_token_hash: hashToken(token) });
  if (error) throw new Error("Couldn't create the link.");
  revalidatePath("/", "layout");
  return `/s/${token}`;
}

export async function turnOffLink(id: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("turn_off_todo_link", { p_todo_id: id });
  if (error) throw new Error("Couldn't turn off the link.");
  revalidatePath("/", "layout");
}

export async function withdrawInvite(inviteId: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("withdraw_invite", { p_invite_id: inviteId });
  if (error) throw new Error("Couldn't cancel the invite.");
  revalidatePath("/", "layout");
}

export async function removeMember(id: string, userId: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("remove_member", { p_todo_id: id, p_user_id: userId });
  if (error) throw new Error("Couldn't remove that person.");
  revalidatePath("/", "layout");
}

export async function leaveTodo(id: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("leave_todo", { p_todo_id: id });
  if (error) throw new Error("Couldn't leave the todo.");
  revalidatePath("/", "layout");
  // The todo's screen would otherwise re-render as "not available".
  redirect("/");
}

export async function removeSuggestion(canonical: string) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("invite_contacts").delete().eq("owner_id", user.id).eq("canonical", canonical);
  if (error) throw new Error("Couldn't remove the suggestion.");
  revalidatePath("/", "layout");
}

export async function acceptShare(token: string) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("accept_share", { p_token: token });
  if (error) throw new Error("Couldn't accept the todo.");
  // If it was taken or revoked in the meantime, the share page explains that.
  redirect(data ? "/" : `/s/${encodeURIComponent(token)}`);
}

export async function rejectShare(token: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("reject_share", { p_token: token });
  if (error) throw new Error("Couldn't reject the todo.");
  // The share page shows the outcome, including "no longer available" if it changed meanwhile.
  redirect(`/s/${encodeURIComponent(token)}`);
}

export async function switchAccount(token: string) {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect(`/s/${encodeURIComponent(token)}`);
}

export async function deleteTodo(id: string) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("todos").delete().eq("id", id).select("id").maybeSingle();
  if (error || !data) throw new Error("Couldn't delete the todo.");
  revalidatePath("/", "layout");
  redirect("/");
}

/** Errors are returned rather than thrown, so the input can keep what was typed. */
export async function addAttachment(todoId: string, name: string, address: string): Promise<{ error?: string }> {
  const { supabase } = await requireUser();
  let url: URL;
  try {
    url = new URL(address.trim());
  } catch {
    return { error: await msg("enterAWebAddressLikeHttpsExample") };
  }
  if (!["http:", "https:"].includes(url.protocol) || url.href.length > 2048) return { error: await msg("enterAWebAddressLikeHttpsExample") };

  const label = [...(name.trim() || url.hostname)].slice(0, 200).join("");
  const { error } = await supabase.rpc("add_attachment", { p_todo_id: todoId, p_name: label, p_url: url.href });
  if (error) return { error: error.code === "54000" ? await msg("aTodoCanHaveAttachmentsRemoveOne") : await msg("couldnTAttachThatPleaseTryAgain") };
  revalidatePath("/", "layout");
  return {};
}

export async function removeAttachment(id: string) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("remove_attachment", { p_id: id });
  if (error || !data) throw new Error("Couldn't remove the attachment.");
  revalidatePath("/", "layout");
}

export async function setInviteAssigned(id: string, inviteId: string, assigned: boolean) {
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("set_invite_assigned", { p_todo_id: id, p_invite_id: inviteId, p_assigned: assigned });
  if (error) throw new Error("Couldn't change who this is for.");
  revalidatePath("/", "layout");
}

/** Invites an address to the todo and assigns it to them, in one step. */
export async function inviteAndAssign(id: string, email: string): Promise<{ error?: string; message?: string; path?: string }> {
  const { supabase } = await requireUser();
  const address = email.trim();
  if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(address)) return { error: await msg("enterAnEmailAddress") };

  const token = newToken();
  const { data, error } = await supabase.rpc("invite_to_todo", { p_todo_id: id, p_email: address, p_token_hash: hashToken(token) });
  if (error) return { error: await msg("couldnTInviteThemPleaseTryAgain") };
  if (data.status === "member") return { error: await msg("theyReAlreadyOnThisTickThem") };
  if (data.status !== "created") return { error: await msg("theyReAlreadyInvitedTickThemIn") };

  const assigned = await supabase.rpc("set_invite_assigned", { p_todo_id: id, p_invite_id: data.id, p_assigned: true });
  const outcome = await sendInviteEmail(supabase, data.id, token);
  revalidatePath("/", "layout");
  if (assigned.error) return { error: await msg("theyReInvitedButItCouldnT") };
  return outcome === "sent"
    ? { message: `Invite sent to ${address}. It's theirs once they accept.` }
    : { message: `${address} is invited, but no email went out. Send them this link.`, path: `/s/${token}` };
}

/** Deletes a todo from a list it is shown in, so unlike `deleteTodo` the caller stays where they are. */
export async function deleteSubtask(id: string) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("todos").delete().eq("id", id).select("id");
  if (error || !data?.length) throw new Error("Couldn't delete the subtask.");
  revalidatePath("/", "layout");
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
  const { supabase, user } = await requireUser();
  if (!isLocale(locale)) throw new Error("That language isn't available.");
  const { error } = await supabase.from("user_settings").upsert({ user_id: user.id, locale }, { onConflict: "user_id" });
  if (error) throw new Error("Couldn't save the language.");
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
  const { supabase, user } = await requireUser();
  if (!isSort(sort)) throw new Error("That isn't a way to sort.");
  const { error } = await saveSort(supabase, user.id, board, sort, guest);
  if (error) throw new Error("Couldn't change the sort.");
  revalidatePath("/", "layout");
}

/** A board's sort lives on the board, and the default board's on the person's preferences. */
async function saveSort(supabase: Client, userId: string, board: string | null, sort: string, guest = false) {
  if (board === null) return supabase.from("board_preferences").upsert({ user_id: userId, sort }, { onConflict: "user_id" });
  if (!isBoardId(board)) return { error: new Error("That isn't a board.") };
  if (guest) return supabase.from("board_member_sorts").upsert({ user_id: userId, board_id: board, sort }, { onConflict: "board_id,user_id" });
  return supabase.from("boards").update({ sort }).eq("id", board).eq("user_id", userId);
}

const MOST_NOTES = 2000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What dropping a note across the pinned line does: nothing, or pin and unpin it. */
export async function setDropPins(mode: string) {
  const { supabase, user } = await requireUser();
  if (mode !== "block" && mode !== "pin") throw new Error("That isn't a choice.");
  const { error } = await supabase.from("board_preferences").upsert({ user_id: user.id, drop_pins: mode }, { onConflict: "user_id" });
  if (error) throw new Error("Couldn't change that.");
  revalidatePath("/", "layout");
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

export type CommentResult = { error?: string };

async function commentProblem(body: string, failure: string): Promise<CommentResult | null> {
  const length = [...body.replace(/\r\n/g, "\n").trim()].length;
  if (isBlank(body)) return { error: await msg("writeSomethingFirst") };
  if (length > COMMENT_MAX) return { error: await msg("commentMax", { max: COMMENT_MAX }) };
  return failure ? { error: failure } : null;
}

/** Errors are returned rather than thrown, so the input can keep what was typed. */
export async function addComment(todoId: string, body: string): Promise<CommentResult> {
  const { supabase } = await requireUser();
  const invalid = await commentProblem(body, "");
  if (invalid) return invalid;
  const { error } = await supabase.rpc("add_comment", { p_todo_id: todoId, p_body: body });
  if (error) return { error: await msg("couldnTPostYourCommentPleaseTry") };
  revalidatePath("/", "layout");
  return {};
}

export async function editComment(id: number, body: string): Promise<CommentResult> {
  const { supabase } = await requireUser();
  const invalid = await commentProblem(body, "");
  if (invalid) return invalid;
  const { data, error } = await supabase.rpc("edit_comment", { p_id: id, p_body: body });
  if (error || !data) return { error: await msg("couldnTSaveYourCommentPleaseTry") };
  revalidatePath("/", "layout");
  return {};
}

export async function deleteComment(id: number): Promise<CommentResult> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("delete_comment", { p_id: id });
  if (error || !data) return { error: await msg("couldnTDeleteTheCommentPleaseTry") };
  revalidatePath("/", "layout");
  return {};
}

/** Called while the todo is on screen: its comment notification counts as read. */
export async function markCommentsRead(todoId: string) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("mark_comments_read", { p_todo_id: todoId });
  if (!error && data) revalidatePath("/", "layout");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

/** The names of a person's boards, the default one included, and what the default one is called. */
async function boardNames(supabase: Client, exceptId: string | null) {
  const [boards, preference] = await Promise.all([
    supabase.from("boards").select("id, name, color, position").order("position"),
    supabase.from("board_preferences").select("default_name").maybeSingle(),
  ]);
  if (boards.error || preference.error) throw new Error("Couldn't read your boards.");
  const defaultName = preference.data?.default_name ?? (await getTranslations("boards"))("defaultName");
  const others = (boards.data ?? []).filter((b) => b.id !== exceptId).map((b) => b.name);
  if (exceptId !== null) others.push(defaultName);
  return { others, boards: boards.data ?? [] };
}

/** Adds a board with a color the person's other boards do not have yet, and says where it is. */
export async function addBoard(name: string, style?: { color?: string; surface?: string; tint?: string }): Promise<{ error?: string; id?: string }> {
  const { supabase, user } = await requireUser();
  const { others, boards } = await boardNames(supabase, "");
  const checked = validateBoardName(String(name ?? ""), others, await getTranslations("errors"));
  if (!checked.ok) return { error: checked.error };
  if (boards.length >= 11) return { error: await msg("boardLimit") };
  const preference = await supabase.from("board_preferences").select("default_color").maybeSingle();
  const used = [...boards.map((b) => b.color), preference.data?.default_color ?? "yellow"] as Parameters<typeof nextColor>[0];
  const position = boards.length ? Math.max(...boards.map((b) => b.position)) + 1024 : 1024;
  const { data, error } = await supabase
    .from("boards")
    .insert({ user_id: user.id, name: checked.value, color: style?.color && isColor(style.color) ? style.color : nextColor(used), surface: isSurface(style?.surface) ? style.surface : "dots", surface_tint: isTint(style?.tint) ? style.tint : "natural", position })
    .select("id")
    .single();
  if (error) return { error: error.code === "23505" ? await msg("boardNameTaken") : error.code === "23514" ? await msg("boardLimit") : await msg("couldnTSaveTheBoardPleaseTry") };
  revalidatePath("/", "layout");
  return { id: data.id };
}

/** Renames a board. The default board is `null`: its name is kept on the person's preferences. */
export async function renameBoard(board: string | null, name: string): Promise<{ error?: string }> {
  const { supabase, user } = await requireUser();
  if (board !== null && !isBoardId(board)) return { error: await msg("couldnTSaveTheBoardPleaseTry") };
  const { others } = await boardNames(supabase, board);
  const checked = validateBoardName(String(name ?? ""), others, await getTranslations("errors"));
  if (!checked.ok) return { error: checked.error };
  const { error } =
    board === null
      ? await supabase.from("board_preferences").upsert({ user_id: user.id, default_name: checked.value }, { onConflict: "user_id" })
      : await supabase.from("boards").update({ name: checked.value }).eq("id", board).eq("user_id", user.id);
  if (error) return { error: error.code === "23505" ? await msg("boardNameTaken") : await msg("couldnTSaveTheBoardPleaseTry") };
  revalidatePath("/", "layout");
  return {};
}

export async function recolorBoard(board: string | null, color: string) {
  const { supabase, user } = await requireUser();
  if (!isColor(color) || (board !== null && !isBoardId(board))) throw new Error("That isn't a color.");
  const { error } =
    board === null
      ? await supabase.from("board_preferences").upsert({ user_id: user.id, default_color: color }, { onConflict: "user_id" })
      : await supabase.from("boards").update({ color }).eq("id", board).eq("user_id", user.id);
  if (error) throw new Error("Couldn't change the color.");
  revalidatePath("/", "layout");
}

/** A board's surface, the backdrop behind its notes. The default board's is kept on the person's preferences. */
export async function setBoardSurface(board: string | null, surface: string) {
  const { supabase, user } = await requireUser();
  if (!isSurface(surface) || (board !== null && !isBoardId(board))) throw new Error("That isn't a surface.");
  const { error } =
    board === null
      ? await supabase.from("board_preferences").upsert({ user_id: user.id, default_surface: surface }, { onConflict: "user_id" })
      : await supabase.from("boards").update({ surface }).eq("id", board).eq("user_id", user.id);
  if (error) throw new Error("Couldn't change the surface.");
  revalidatePath("/", "layout");
}

/** The color of a board's surface, chosen apart from its pattern. */
export async function setBoardTint(board: string | null, tint: string) {
  const { supabase, user } = await requireUser();
  if (!isTint(tint) || (board !== null && !isBoardId(board))) throw new Error("That isn't a color.");
  const { error } =
    board === null
      ? await supabase.from("board_preferences").upsert({ user_id: user.id, default_surface_tint: tint }, { onConflict: "user_id" })
      : await supabase.from("boards").update({ surface_tint: tint }).eq("id", board).eq("user_id", user.id);
  if (error) throw new Error("Couldn't change the color.");
  revalidatePath("/", "layout");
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
  const { supabase, user } = await requireUser();
  if (!isBoardId(board)) throw new Error("That isn't a board.");
  const { error } = await supabase.from("boards").delete().eq("id", board).eq("user_id", user.id);
  if (error) throw new Error("Couldn't delete the board.");
  revalidatePath("/", "layout");
  // The board that was open is gone, so the person is on the default one.
  redirect("/");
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
