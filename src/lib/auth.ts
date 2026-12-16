import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

/** Verifies the user with Supabase (not just the cookie), or redirects to sign-in. */
export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}
