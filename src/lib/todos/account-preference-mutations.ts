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
