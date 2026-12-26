import { revalidatePath } from "next/cache";
import type { Translate } from "@/i18n/translate";
import type { requireUser } from "@/lib/auth";
import { isUncertainMutationStatus } from "@/lib/form-operations/mutation-outcome";
import { BATCH_LIMIT, isBoardId, isSurface, isTint, nextColor, UNSORTED, validateBoardName, type CardOutcome } from "./boards";
import { isColor } from "./notes";
import { isSort } from "./order";

type Actor = Awaited<ReturnType<typeof requireUser>>;

export async function saveSort(supabase: Actor["supabase"], userId: string, board: string | null, sort: string, guest = false) {
  if (board === UNSORTED) return sort === "custom" ? { data: null, error: new Error("Unsorted has no order of its own.") } : supabase.from("board_preferences").upsert({ user_id: userId, unsorted_sort: sort }, { onConflict: "user_id" });
  if (board === null) return supabase.from("board_preferences").upsert({ user_id: userId, sort }, { onConflict: "user_id" });
  if (!isBoardId(board)) return { data: null, error: new Error("That isn't a board.") };
  if (guest) return supabase.from("board_member_sorts").upsert({ user_id: userId, board_id: board, sort }, { onConflict: "board_id,user_id" });
  return supabase.from("boards").update({ sort }).eq("id", board).eq("user_id", userId).select("id");
}

export async function setBoardSortMutation(sort: string, board: string | null, guest: boolean, { supabase, user }: Actor) {
  if (!isSort(sort)) throw new Error("That isn't a way to sort.");
  const { data, error } = await saveSort(supabase, user.id, board, sort, guest);
  if (error || (board !== null && board !== UNSORTED && !guest && !data?.length)) throw new Error("Couldn't change the sort.");
  revalidatePath("/", "layout");
}

async function boardNames(supabase: Actor["supabase"], exceptId: string | null, boardsText: Translate) {
  const [boards, preference] = await Promise.all([
    supabase.from("boards").select("id, name, color, position").order("position"),
    supabase.from("board_preferences").select("default_name").maybeSingle(),
  ]);
  if (boards.error || preference.error) throw new Error("Couldn't read your boards.");
  const defaultName = preference.data?.default_name ?? boardsText("defaultName");
  const others = (boards.data ?? []).filter((b) => b.id !== exceptId).map((b) => b.name);
  if (exceptId !== null) others.push(defaultName);
  return { others, boards: boards.data ?? [] };
}

export async function addBoardMutation(name: string, style: { color?: string; surface?: string; tint?: string } | undefined, { supabase, user }: Actor, t: Translate, boardsText: Translate, id?: string): Promise<{ error?: string; id?: string; uncertain?: boolean }> {
  // A repeat of a save whose answer was lost: the board is already there, so it is the answer.
  if (id && isBoardId(id)) {
    const existing = await supabase.from("boards").select("id").eq("id", id).eq("user_id", user.id).maybeSingle();
    if (existing.data) return { id: existing.data.id };
  }
  const { others, boards } = await boardNames(supabase, "", boardsText);
  const checked = validateBoardName(String(name ?? ""), others, t);
  if (!checked.ok) return { error: checked.error };
  if (boards.length >= 11) return { error: t("boardLimit") };
  const preference = await supabase.from("board_preferences").select("default_color").maybeSingle();
  const used = [...boards.map((b) => b.color), preference.data?.default_color ?? "yellow"] as Parameters<typeof nextColor>[0];
  const position = boards.length ? Math.max(...boards.map((b) => b.position)) + 1024 : 1024;
  const { data, error, status } = await supabase.from("boards")
    .insert({ ...(id && isBoardId(id) && { id }), user_id: user.id, name: checked.value, color: style?.color && isColor(style.color) ? style.color : nextColor(used), surface: isSurface(style?.surface) ? style.surface : "dots", surface_tint: isTint(style?.tint) ? style.tint : "natural", position })
    .select("id").single();
  if (error) return { error: error.code === "23505" ? t("boardNameTaken") : error.code === "23514" ? t("boardLimit") : t("couldnTSaveTheBoardPleaseTry"), ...(isUncertainMutationStatus(status) && { uncertain: true }) };
  if (!data) return { error: t("couldnTSaveTheBoardPleaseTry"), uncertain: true };
  revalidatePath("/", "layout");
  return { id: data.id };
}

export async function renameBoardMutation(board: string | null, name: string, { supabase, user }: Actor, t: Translate, boardsText: Translate): Promise<{ error?: string; uncertain?: boolean }> {
  if (board !== null && !isBoardId(board)) return { error: t("couldnTSaveTheBoardPleaseTry") };
  const { others } = await boardNames(supabase, board, boardsText);
  const checked = validateBoardName(String(name ?? ""), others, t);
  if (!checked.ok) return { error: checked.error };
  const { data, error, status } = board === null
    ? await supabase.from("board_preferences").upsert({ user_id: user.id, default_name: checked.value }, { onConflict: "user_id" })
    : await supabase.from("boards").update({ name: checked.value }).eq("id", board).eq("user_id", user.id).select("id");
  if (error || (board !== null && !data?.length)) return { error: error?.code === "23505" ? t("boardNameTaken") : t("couldnTSaveTheBoardPleaseTry"), ...(error && isUncertainMutationStatus(status) && { uncertain: true }) };
  revalidatePath("/", "layout");
  return {};
}

export async function recolorBoardMutation(board: string | null, color: string, { supabase, user }: Actor) {
  if (!isColor(color) || (board !== null && !isBoardId(board))) throw new Error("That isn't a color.");
  const { data, error } = board === null
    ? await supabase.from("board_preferences").upsert({ user_id: user.id, default_color: color }, { onConflict: "user_id" })
    : await supabase.from("boards").update({ color }).eq("id", board).eq("user_id", user.id).select("id");
  if (error || (board !== null && !data?.length)) throw new Error("Couldn't change the color.");
  revalidatePath("/", "layout");
}

export async function setBoardSurfaceMutation(board: string | null, surface: string, { supabase, user }: Actor) {
  if (!isSurface(surface) || (board !== null && !isBoardId(board))) throw new Error("That isn't a surface.");
  const { data, error } = board === null
    ? await supabase.from("board_preferences").upsert({ user_id: user.id, default_surface: surface }, { onConflict: "user_id" })
    : await supabase.from("boards").update({ surface }).eq("id", board).eq("user_id", user.id).select("id");
  if (error || (board !== null && !data?.length)) throw new Error("Couldn't change the surface.");
  revalidatePath("/", "layout");
}

export async function setBoardTintMutation(board: string | null, tint: string, { supabase, user }: Actor) {
  if (!isTint(tint) || (board !== null && !isBoardId(board))) throw new Error("That isn't a color.");
  const { data, error } = board === null
    ? await supabase.from("board_preferences").upsert({ user_id: user.id, default_surface_tint: tint }, { onConflict: "user_id" })
    : await supabase.from("boards").update({ surface_tint: tint }).eq("id", board).eq("user_id", user.id).select("id");
  if (error || (board !== null && !data?.length)) throw new Error("Couldn't change the color.");
  revalidatePath("/", "layout");
}

export async function arrangeBoardsMutation(ids: string[], { supabase, user }: Actor) {
  if (!Array.isArray(ids) || ids.length > 64 || !ids.every(isBoardId) || new Set(ids).size !== ids.length) throw new Error("That isn't a board.");
  const { data, error } = await supabase.from("boards").select("id");
  // Only boards that are the person's own can be put in order, and all of them must be named.
  if (error || data.length !== ids.length || !data.every((b) => ids.includes(b.id))) throw new Error("Couldn't move the board.");
  const results = await Promise.all(ids.map((id, i) => supabase.from("boards").update({ position: i + 1 }).eq("id", id).eq("user_id", user.id)));
  if (results.some((r) => r.error)) throw new Error("Couldn't move the board.");
  revalidatePath("/", "layout");
}

/** A place a todo can be on for a person: a board id, "focus", or null for none. Unsorted is only the absence of places. */
export type Place = string | null;
const isPlace = (value: unknown): value is Place => value === null || value === "focus" || isBoardId(value);

/**
 * Takes a todo off one place and puts it on another, in one step: taking off alone is `to = null`, putting on alone `from = null`,
 * and moving both. A todo on several boards keeps the others.
 */
export async function placeTodoMutation(todoId: string, from: Place, to: Place, { supabase }: Actor) {
  if (!isBoardId(todoId) || !isPlace(from) || !isPlace(to)) throw new Error("That isn't a board.");
  const { error } = await supabase.rpc("place_todo", { p_todo_id: todoId, p_from: from, p_to: to });
  if (error) throw new Error("Couldn't move the todo.");
  revalidatePath("/", "layout");
}

/** Places many cards in one call; each card the person may not move comes back as skipped while the others go. */
export async function placeCardsMutation(todoIds: string[], from: Place, to: Place, { supabase }: Actor): Promise<CardOutcome[]> {
  if (!todoIds.length || todoIds.length > BATCH_LIMIT || !todoIds.every(isBoardId) || !isPlace(from) || !isPlace(to) || from === to) {
    throw new Error("That isn't a batch of cards.");
  }
  const { data, error } = await supabase.rpc("place_cards", { p_todo_ids: todoIds, p_from: from, p_to: to });
  if (error) throw new Error("Couldn't move the cards.");
  revalidatePath("/", "layout");
  return (data as { todo_id: string; outcome: CardOutcome["outcome"]; took_off: boolean; put_on: boolean }[])
    .map((r) => ({ id: r.todo_id, outcome: r.outcome, tookOff: r.took_off, putOn: r.put_on }));
}
