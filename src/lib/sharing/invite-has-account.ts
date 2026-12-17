import { createClient } from "@supabase/supabase-js";

/**
 * Whether the address on an invite already has an account, to pick which introduction its
 * email gets. Uses the secret key, so call it only for an invite the caller has just claimed,
 * and never let the answer reach them: it would tell them who is registered.
 */
export async function inviteHasAccount(inviteId: string): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return false;
  try {
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await supabase.rpc("invite_has_account", { p_invite_id: inviteId });
    if (error) throw new Error(error.message);
    return data === true;
  } catch (e) {
    console.error(`invite ${inviteId}: account lookup failed:`, e instanceof Error ? e.message : e);
    return false;
  }
}
