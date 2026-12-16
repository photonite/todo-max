import { createClient } from "@supabase/supabase-js";
import nodemailer from "nodemailer";
import type { NotificationKind } from "./copy";
import { renderEmail } from "./email";

type Claimed = { id: number; kind: NotificationKind; actor_name: string; todo_title: string; email: string };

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

  const url = new URL(SMTP_URL);
  const transport = nodemailer.createTransport({
    host: url.hostname,
    port: Number(url.port) || (url.protocol === "smtps:" ? 465 : 587),
    secure: url.protocol === "smtps:",
    auth: url.username
      ? { user: decodeURIComponent(url.username), pass: decodeURIComponent(url.password) }
      : undefined,
    connectionTimeout: 10_000,
    socketTimeout: 10_000,
  });

  let sent = 0;
  let failed = 0;
  for (const n of claimed) {
    try {
      await transport.sendMail({ from: MAIL_FROM, to: n.email, ...renderEmail(n, APP_URL) });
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
