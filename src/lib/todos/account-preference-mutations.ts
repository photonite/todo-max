import { revalidatePath } from "next/cache";
import { isLocale } from "@/i18n/locales";
import type { requireUser } from "@/lib/auth";

type Actor = Awaited<ReturnType<typeof requireUser>>;

export async function saveLocaleMutation(locale: string, { supabase, user }: Actor) {
  if (!isLocale(locale)) throw new Error("That language isn't available.");
  const { error } = await supabase.from("user_settings").upsert({ user_id: user.id, locale }, { onConflict: "user_id" });
  if (error) throw new Error("Couldn't save the language.");
}

export async function removeSuggestionMutation(canonical: string, { supabase, user }: Actor) {
  const { error } = await supabase.from("invite_contacts").delete().eq("owner_id", user.id).eq("canonical", canonical);
  if (error) throw new Error("Couldn't remove the suggestion.");
  revalidatePath("/", "layout");
}

export async function markAllNotificationsReadMutation({ supabase, user }: Actor) {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) throw new Error("Couldn't update the notifications.");
  revalidatePath("/", "layout");
}

export async function markCommentsReadMutation(todoId: string, { supabase }: Actor) {
  const { data, error } = await supabase.rpc("mark_comments_read", { p_todo_id: todoId });
  if (!error && data) revalidatePath("/", "layout");
}
