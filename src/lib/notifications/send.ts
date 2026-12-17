import { createClient } from "@supabase/supabase-js";
import { createTransport } from "@/lib/mail";
import type { NotificationKind } from "./copy";
import { renderEmail, type EmailDetails } from "./email";
import { isLocale, type Locale } from "@/i18n/locales";

type Claimed = { id: number; kind: NotificationKind; actor_name: string; todo_id: string; todo_title: string; email: string; comment_count: number; actor_names: string[]; details: EmailDetails | null };

/**
 * Sends the notification emails that are due. This is the only code that uses the
 * Supabase secret key, which bypasses RLS: never call it on behalf of a user request.
 */
export async function sendDueEmails() {
  const { SMTP_URL, MAIL_FROM, APP_URL, SUPABASE_SECRET_KEY } = process.env;
  // Accessed directly: Next.js only inlines NEXT_PUBLIC_ variables that are not destructured.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // Without a mail server, claim nothing, so no attempts are used up.
  if (!SMTP_URL) return { sent: 0, failed: 0 };
  if (!MAIL_FROM || !APP_URL || !SUPABASE_SECRET_KEY || !supabaseUrl)
    throw new Error("Email is half configured: set MAIL_FROM, APP_URL and SUPABASE_SECRET_KEY.");

  const supabase = createClient(supabaseUrl, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.rpc("claim_due_emails");
  if (error) throw new Error(`Couldn't claim emails: ${error.message}`);

  const claimed = (data ?? []) as Claimed[];
  if (!claimed.length) return { sent: 0, failed: 0 };

  // Each email is written in its recipient's language: the one they chose, English when they never did.
  const locales = new Map<number, Locale>();
  const owners = await supabase.from("notifications").select("id, user_id").in("id", claimed.map((n) => n.id));
  if (owners.data?.length) {
    const chosen = await supabase.from("user_settings").select("user_id, locale").in("user_id", owners.data.map((o) => o.user_id));
    const byUser = new Map((chosen.data ?? []).map((s) => [s.user_id, s.locale] as const));
    for (const o of owners.data) {
      const locale = byUser.get(o.user_id);
      if (locale && isLocale(locale)) locales.set(o.id, locale);
    }
  }

  const transport = createTransport(SMTP_URL);

  let sent = 0;
  let failed = 0;
  for (const n of claimed) {
    try {
      await transport.sendMail({ from: MAIL_FROM, to: n.email, ...renderEmail(n, APP_URL, locales.get(n.id)) });
    } catch (e) {
      failed++;
      console.error(`notification ${n.id}: email failed:`, e instanceof Error ? e.message : e);
      await supabase.rpc("mark_email_failed", { p_id: n.id });
      continue;
    }
    sent++;
    const marked = await supabase.rpc("mark_email_sent", { p_id: n.id });
    if (marked.error) console.error(`notification ${n.id}: sent but not recorded:`, marked.error.message);
  }
  return { sent, failed };
}
