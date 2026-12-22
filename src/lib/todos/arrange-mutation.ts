import { revalidatePath } from "next/cache";
import type { requireUser } from "@/lib/auth";
import { saveSort } from "./board-mutations";
import { sharedFor } from "./look-mutations";

type Actor = Awaited<ReturnType<typeof requireUser>>;

const MOST_NOTES = 2000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Saves the order the viewer arranged their notes in, and shows the board that way. Pinned notes stay first.
 * `change` is a note that was dropped across the pinned line and is pinned or unpinned by it.
 */
export async function arrangeNotesMutation(ids: string[], change: { id: string; pinned: boolean } | undefined, board: string | null, guest: boolean, { supabase, user }: Actor) {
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

/** Pins or unpins a note. In a custom order a pinned note joins the end of the pinned ones, and an unpinned one goes back to not being arranged. */
export async function setPinnedMutation(id: string, pinned: boolean, board: string | null, { supabase, user }: Actor) {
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
