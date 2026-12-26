import type { createClient } from "@/lib/supabase/server";
import { isUncertainMutationStatus } from "@/lib/form-operations/mutation-outcome";
import type { Color } from "@/lib/todos/notes";
import type { Existing, Payload } from "./write";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** The person's boards, read through their own session. `defaultName` is what the default board is called until renamed. */
export async function readExisting(supabase: Supabase, defaultName: string): Promise<Existing> {
  const [boards, preference] = await Promise.all([
    supabase.from("boards").select("name, color, position"),
    supabase.from("board_preferences").select("default_name, default_color").maybeSingle(),
  ]);
  if (boards.error || preference.error) throw new Error(`read boards: ${(boards.error ?? preference.error)!.message}`);
  const rows = boards.data ?? [];
  return {
    names: [...rows.map((b) => b.name), preference.data?.default_name ?? defaultName],
    colors: [...rows.map((b) => b.color as Color), (preference.data?.default_color ?? "yellow") as Color],
    positions: rows.map((b) => b.position),
  };
}

export type Made = { ok: true; board: string | null } | { ok: false; reason: "tooManyBoards" | "failed" | "unknown" };

/**
 * Makes the whole import in one call to the database, so in one transaction: all of it, or, on any error, none of it. With no answer,
 * or one lost on the way, it is not known which, so that is said rather than guessed.
 */
export async function importPlan(supabase: Supabase, payload: Payload): Promise<Made> {
  const { data, error, status } = await supabase.rpc("import_plan", { p_plan: payload });
  if (!error) return { ok: true, board: data ?? null };
  console.error(`Import failed: ${error.message}`);
  if (error.code === "23514" && error.message.includes("too many boards")) return { ok: false, reason: "tooManyBoards" };
  return { ok: false, reason: isUncertainMutationStatus(status) ? "unknown" : "failed" };
}
