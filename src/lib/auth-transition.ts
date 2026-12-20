import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export async function endLocalSession() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error && !isAuthSessionMissingError(error)) throw new Error("Couldn't sign out.");
}
