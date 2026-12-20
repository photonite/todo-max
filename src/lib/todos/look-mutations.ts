import { revalidatePath } from "next/cache";
import type { requireUser } from "@/lib/auth";
import { isBoardId } from "./boards";
import { isColor, isFrame, isPaper, isSize } from "./notes";

type Actor = Awaited<ReturnType<typeof requireUser>>;

export async function sharedFor(supabase: Actor["supabase"], board: string | null, part: "order" | "styling") {
  if (!board || !isBoardId(board)) return false;
  const { data, error } = await supabase.rpc("get_shared_boards");
  if (error) throw new Error("Couldn't load the board.");
  const row = (data ?? []).find((b: { id: string }) => b.id === board) as { share_order: boolean; share_styling: boolean } | undefined;
  if (row) return part === "order" ? row.share_order : row.share_styling;
  const own = await supabase.from("boards").select("share_order, share_styling, is_shared").eq("id", board).maybeSingle();
  return own.data?.is_shared ? (part === "order" ? own.data.share_order : own.data.share_styling) : false;
}

export async function setLookMutation(id: string, look: { color: string } | { paper: string }, { supabase }: Actor) {
  const value = "color" in look ? (isColor(look.color) ? { color: look.color } : null) : isPaper(look.paper) ? { paper: look.paper } : null;
  if (!value) throw new Error("Unknown color or paper.");
  const { data, error } = await supabase.from("todos").update(value).eq("id", id).select("id");
  if (error || !data?.length) throw new Error("Couldn't change the note.");
  revalidatePath("/", "layout");
}

export async function setFrameMutation(id: string, frame: string | null, board: string | null, { supabase, user }: Actor) {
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

export async function setSizeMutation(id: string, size: string | null, board: string | null, { supabase, user }: Actor) {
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
