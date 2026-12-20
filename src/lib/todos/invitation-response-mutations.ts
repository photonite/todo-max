import { revalidatePath } from "next/cache";
import type { requireUser } from "@/lib/auth";
import { isBoardId } from "./boards";

type Actor = Awaited<ReturnType<typeof requireUser>>;

export async function acceptShareMutation(token: string, { supabase }: Actor) {
  const { data, error } = await supabase.rpc("accept_share", { p_token: token });
  if (error) throw new Error("Couldn't accept the todo.");
  return data ? "/" : `/s/${encodeURIComponent(token)}`;
}

export async function rejectShareMutation(token: string, { supabase }: Actor) {
  const { error } = await supabase.rpc("reject_share", { p_token: token });
  if (error) throw new Error("Couldn't reject the todo.");
  return `/s/${encodeURIComponent(token)}`;
}

export async function acceptBoardShareMutation(token: string, { supabase }: Actor) {
  const { data: accepted, error } = await supabase.rpc("accept_board_share", { p_token: token });
  if (error) throw new Error("Couldn't accept the board invitation.");
  if (!accepted) return `/board-invite/${encodeURIComponent(token)}`;
  const { data, error: previewError } = await supabase.rpc("get_board_share_preview", { p_token: token });
  if (previewError || !data || data.state !== "member" || !isBoardId(data.board_id)) {
    throw new Error("Couldn't open the shared board.");
  }
  revalidatePath("/", "layout");
  return `/b/${data.board_id}?joined=1`;
}

export async function declineBoardShareMutation(token: string, { supabase }: Actor) {
  const { data, error } = await supabase.rpc("decline_board_share", { p_token: token });
  if (error || !data) throw new Error("Couldn't decline the board invitation.");
  revalidatePath("/", "layout");
  return "/";
}

export async function acceptBoardInvitationMutation(inviteId: string, { supabase }: Actor) {
  if (!isBoardId(inviteId)) throw new Error("Invalid invitation.");
  const { data, error } = await supabase.rpc("accept_board_invite", { p_invite_id: inviteId });
  if (error || !isBoardId(data)) throw new Error("Couldn't accept the board invitation.");
  revalidatePath("/", "layout");
  return `/b/${data}?joined=1`;
}

export async function acceptTodoInvitationMutation(inviteId: string, { supabase }: Actor) {
  if (!isBoardId(inviteId)) throw new Error("Invalid invitation.");
  const { data, error } = await supabase.rpc("accept_todo_invite", { p_invite_id: inviteId });
  if (error || !isBoardId(data)) throw new Error("Couldn't accept the invitation.");
  revalidatePath("/", "layout");
  return `/t/${data}`;
}

export async function declineInvitationMutation(kind: "board" | "todo", inviteId: string, { supabase }: Actor) {
  if (!isBoardId(inviteId)) throw new Error("Invalid invitation.");
  const { data, error } = kind === "board"
    ? await supabase.rpc("decline_board_invite", { p_invite_id: inviteId })
    : await supabase.rpc("decline_todo_invite", { p_invite_id: inviteId });
  if (error || !data) throw new Error("Couldn't decline the invitation.");
  revalidatePath("/", "layout");
}
