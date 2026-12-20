import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/actions";
import type { requireUser } from "@/lib/auth";
import type { Translate } from "@/i18n/translate";
import { isUncertainMutationStatus } from "@/lib/form-operations/mutation-outcome";
import { isBoardId } from "./boards";
import { readTodoForm } from "./form-values";
import { hasDue, isKind, type Kind } from "./kinds";
import { isFrame, isSize, randomColor } from "./notes";
import { validateTodo } from "./validation";

export async function createTodoMutation(
  form: FormData,
  { supabase }: Awaited<ReturnType<typeof requireUser>>,
  t: Translate,
): Promise<FormState> {
  const values = readTodoForm(form);
  const result = validateTodo(values, t);
  if (!result.ok) return { error: result.error, values };

  const frame = String(form.get("frame") ?? "");
  const board = String(form.get("board") ?? "");
  const size = String(form.get("size") ?? "");
  const asked = form.get("kind");
  const sharedBoard = form.get("sharedBoard");
  if ((frame && !isFrame(frame)) || (size && !isSize(size)) || (board && !isBoardId(board))
    || (asked !== null && !isKind(asked)) || (sharedBoard !== null && sharedBoard !== "true" && sharedBoard !== "false")) {
    return { error: t("couldnTSaveTheTodoPleaseTry"), values };
  }
  const kind: Kind = isKind(asked) ? asked : "todo";
  if (sharedBoard === "true") {
    if (!isBoardId(board)) return { error: t("couldnTSaveTheTodoPleaseTry"), values };
    const { error, status } = await supabase.rpc("create_board_card", {
      p_board_id: board, p_title: result.value.title, p_description: result.value.description,
      p_due_date: hasDue(kind) ? result.value.due_date : null,
      p_color: result.value.color ?? randomColor(), p_paper: result.value.paper ?? "plain",
      p_kind: kind, p_frame: isFrame(frame) ? frame : null, p_size: isSize(size) ? size : undefined,
    });
    if (error) return { error: t("couldnTSaveTheTodoPleaseTry"), values, ...(isUncertainMutationStatus(status) && { uncertain: true }) };
    revalidatePath("/", "layout");
    return { saved: Date.now() };
  }
  const { data, error, status } = await supabase.rpc("create_personal_card", {
    p_title: result.value.title, p_description: result.value.description,
    p_due_date: hasDue(kind) ? result.value.due_date : null,
    p_color: result.value.color ?? randomColor(), p_paper: result.value.paper ?? "plain",
    p_kind: kind, p_frame: isFrame(frame) ? frame : null, p_size: isSize(size) ? size : null,
    p_board_id: isBoardId(board) ? board : null,
  });
  if (error || !data) return { error: t("couldnTSaveTheTodoPleaseTry"), values, ...((!error || isUncertainMutationStatus(status)) && { uncertain: true }) };

  revalidatePath("/", "layout");
  return { saved: Date.now() };
}
