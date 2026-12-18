"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isBoardId } from "@/lib/todos/boards";

export async function acceptBoardShare(token: string) {
  const { supabase } = await requireUser();
  const { data: accepted, error } = await supabase.rpc("accept_board_share", { p_token: token });
  if (error) throw new Error("Couldn't accept the board invitation.");
  if (!accepted) redirect(`/board-invite/${encodeURIComponent(token)}`);

  const { data, error: previewError } = await supabase.rpc("get_board_share_preview", { p_token: token });
  if (previewError || !data || data.state !== "member" || !isBoardId(data.board_id)) {
    throw new Error("Couldn't open the shared board.");
  }
  revalidatePath("/", "layout");
  redirect(`/b/${data.board_id}?joined=1`);
}

export async function declineBoardShare(token: string) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("decline_board_share", { p_token: token });
  if (error || !data) throw new Error("Couldn't decline the board invitation.");
  revalidatePath("/", "layout");
  redirect("/");
}

export async function switchBoardAccount(token: string) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw new Error("Couldn't switch accounts.");
  redirect(`/board-invite/${encodeURIComponent(token)}`);
}
