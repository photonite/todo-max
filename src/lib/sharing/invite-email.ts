import type { createClient } from "@/lib/supabase/server";
import { createTransport, escapeHtml } from "@/lib/mail";

export type InviteEmailOutcome = "sent" | "failed" | "limited" | "unconfigured";

/** Takes only the sender and the link: nothing about the todo can end up in the email. */
export function renderInviteEmail(sender: string, url: string) {
  // The display name is chosen by the sender, so keep it short and on one line.
  const name = sender.replace(/\s+/g, " ").trim().slice(0, 80) || "Someone";
  const line = `${name} invited you to a todo on todo-max`;
  return {
    subject: line,
    text: `${line}\n\nView the invitation: ${url}\n\nIf you weren't expecting this, you can ignore it.\n`,
    html: `<p>${escapeHtml(line)}</p><p><a href="${escapeHtml(url)}">View the invitation</a></p><p>If you weren't expecting this, you can ignore it.</p>`,
  };
}

/** Never throws: the share already exists, and the caller must still show its link. */
export async function sendInviteEmail(
  supabase: Awaited<ReturnType<typeof createClient>>,
  inviteId: string,
  token: string,
): Promise<InviteEmailOutcome> {
  const { SMTP_URL, MAIL_FROM, APP_URL } = process.env;
  if (!SMTP_URL || !MAIL_FROM || !APP_URL) return "unconfigured";
  try {
    // Built from configuration, never from request headers, which the caller controls.
    const url = new URL(`/s/${token}`, APP_URL).href;
    const transport = createTransport(SMTP_URL);
    const { data, error } = await supabase.rpc("claim_invite_email", { p_invite_id: inviteId });
    if (error) throw new Error(error.message);
    if (data.status === "limited") return "limited";
    if (data.status !== "send") return "failed";
    await transport.sendMail({ from: MAIL_FROM, to: data.email, ...renderInviteEmail(data.sender, url) });
    return "sent";
  } catch (e) {
    console.error(`invite ${inviteId}: invitation email failed:`, e instanceof Error ? e.message : e);
    return "failed";
  }
}
