import { revalidatePath } from "next/cache";
import type { CommentResult } from "@/app/actions";
import type { Translate } from "@/i18n/translate";
import type { requireUser } from "@/lib/auth";
import { isUncertainMutationStatus } from "@/lib/form-operations/mutation-outcome";
import { isKind } from "./kinds";
import { COMMENT_MAX, isBlank } from "./timeline";
import { validateTodo } from "./validation";
import type { Status } from "./view";

type Actor = Awaited<ReturnType<typeof requireUser>>;

export async function addSubtaskMutation(parentId: string, title: string, kind: string, { supabase }: Actor, t: Translate): Promise<{ error?: string; uncertain?: boolean }> {
  if (!isKind(kind)) return { error: t("couldnTAddTheSubtaskPleaseTry") };
  const result = validateTodo({ title, description: "", dueDate: "" }, t);
  if (!result.ok) return { error: result.error };
  const { error, status } = await supabase.rpc("add_subtask", { p_parent_id: parentId, p_title: result.value.title, p_kind: kind });
  if (error) return { error: error.code === "23514" ? t("subtasksCanTGoAnyDeeperThan") : t("couldnTAddTheSubtaskPleaseTry"), ...(isUncertainMutationStatus(status) && { uncertain: true }) };
  revalidatePath("/", "layout");
  return {};
}

export async function deleteSubtaskMutation(id: string, { supabase }: Actor) {
  const { data, error } = await supabase.from("todos").delete().eq("id", id).select("id");
  if (error || !data?.length) throw new Error("Couldn't delete the subtask.");
  revalidatePath("/", "layout");
}

export async function setKindMutation(id: string, kind: string, { supabase }: Actor) {
  if (!isKind(kind)) throw new Error("Couldn't change what this is.");
  const { error } = await supabase.rpc("set_card_kind", { p_todo_id: id, p_kind: kind });
  if (error) throw new Error("Couldn't change what this is.");
  revalidatePath("/", "layout");
}

export function isStatus(value: unknown): value is Status {
  return value === "open" || value === "accepted" || value === "in_progress" || value === "done";
}

export async function setStatusMutation(id: string, status: Status, { supabase }: Actor) {
  if (!isStatus(status)) throw new Error("Couldn't update the todo.");
  const { error } = await supabase.rpc("set_todo_status", { p_todo_id: id, p_status: status });
  if (error) throw new Error("Couldn't update the todo.");
  revalidatePath("/", "layout");
}

export async function undoCompleteMutation(id: string, { supabase }: Actor) {
  const { data, error } = await supabase.rpc("undo_complete", { p_todo_id: id });
  if (error) throw new Error("Couldn't undo that.");
  revalidatePath("/", "layout");
  return data === true;
}

function commentProblem(body: string, t: Translate): CommentResult | null {
  const length = [...body.replace(/\r\n/g, "\n").trim()].length;
  if (isBlank(body)) return { error: t("writeSomethingFirst") };
  if (length > COMMENT_MAX) return { error: t("commentMax", { max: COMMENT_MAX }) };
  return null;
}

export async function addCommentMutation(todoId: string, body: string, { supabase }: Actor, t: Translate): Promise<CommentResult> {
  const invalid = commentProblem(body, t);
  if (invalid) return invalid;
  const { error, status } = await supabase.rpc("add_comment", { p_todo_id: todoId, p_body: body });
  if (error) return { error: t("couldnTPostYourCommentPleaseTry"), ...(isUncertainMutationStatus(status) && { uncertain: true }) };
  revalidatePath("/", "layout");
  return {};
}

export async function editCommentMutation(id: number, body: string, { supabase }: Actor, t: Translate): Promise<CommentResult> {
  const invalid = commentProblem(body, t);
  if (invalid) return invalid;
  const { data, error, status } = await supabase.rpc("edit_comment", { p_id: id, p_body: body });
  if (error || !data) return { error: t("couldnTSaveYourCommentPleaseTry"), ...(error && isUncertainMutationStatus(status) && { uncertain: true }) };
  revalidatePath("/", "layout");
  return {};
}

export async function deleteCommentMutation(id: number, { supabase }: Actor, t: Translate): Promise<CommentResult> {
  const { data, error, status } = await supabase.rpc("delete_comment", { p_id: id });
  if (error || !data) return { error: t("couldnTDeleteTheCommentPleaseTry"), ...(error && isUncertainMutationStatus(status) && { uncertain: true }) };
  revalidatePath("/", "layout");
  return {};
}

export async function addAttachmentMutation(todoId: string, name: string, address: string, { supabase }: Actor, t: Translate): Promise<{ error?: string; uncertain?: boolean }> {
  let url: URL;
  try {
    url = new URL(address.trim());
  } catch {
    return { error: t("enterAWebAddressLikeHttpsExample") };
  }
  if (!["http:", "https:"].includes(url.protocol) || url.href.length > 2048) return { error: t("enterAWebAddressLikeHttpsExample") };
  const label = [...(name.trim() || url.hostname)].slice(0, 200).join("");
  const { error, status } = await supabase.rpc("add_attachment", { p_todo_id: todoId, p_name: label, p_url: url.href });
  if (error) return { error: error.code === "54000" ? t("aTodoCanHaveAttachmentsRemoveOne") : t("couldnTAttachThatPleaseTryAgain"), ...(isUncertainMutationStatus(status) && { uncertain: true }) };
  revalidatePath("/", "layout");
  return {};
}

export async function removeAttachmentMutation(id: string, { supabase }: Actor) {
  const { data, error } = await supabase.rpc("remove_attachment", { p_id: id });
  if (error || !data) throw new Error("Couldn't remove the attachment.");
  revalidatePath("/", "layout");
}
