import type { createClient } from "@/lib/supabase/server";
import { renderLayout, userText } from "@/lib/email/layout";
import { createTransport } from "@/lib/mail";
import { inviteHasAccount } from "./invite-has-account";

export type InviteEmailOutcome = "sent" | "failed" | "limited" | "unconfigured";

type Invitation = {
  sender: string;
  /** The title of the todo they are invited to: the only thing about it that goes in the email. */
  title: string;
  /** The title of the todo they are invited in order to do, if there is one. */
  assigned?: string | null;
  hasAccount: boolean;
};

export function renderInviteEmail(invite: Invitation, url: string) {
  // The display name is chosen by the sender, so keep it short and on one line.
  const plain = invite.sender.replace(/\s+/g, " ").trim().slice(0, 80) || "Someone";
  const name = userText(plain, 80);
  const first = name.split(" ")[0];
  const rendered = renderLayout({
    headline: invite.assigned ? `${name} has a job for you` : `${name} wants to do something with you`,
    picture: invite.assigned ? "pin" : "pass",
    note: { title: userText(invite.assigned || invite.title, 120), meta: [`from ${name}`] },
    ...(invite.hasAccount
      ? { body: ["It'll show up on your board, next to your other notes."] }
      : {
          body: ["todo-max is a board of sticky notes you share with people, so you can get things done together. It's free, and you sign in with Google."],
          steps: ["Share a note", "Split it up", "Tick it off"],
        }),
    main: { label: invite.hasAccount ? "Accept" : `Join ${first}`, url },
    secondary: { label: "Decline", url: `${url}?do=decline` },
    footer: "If you weren't expecting this, you can ignore it.",
  });
  // The title stays out of the subject, which shows on lock screens.
  return { subject: `${plain} invited you to a todo on todo-max`, ...rendered };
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
    await transport.sendMail({ from: MAIL_FROM, to: data.email, ...renderInviteEmail({ sender: data.sender, title: data.title, assigned: data.assigned, hasAccount: await inviteHasAccount(inviteId) }, url) });
    return "sent";
  } catch (e) {
    console.error(`invite ${inviteId}: invitation email failed:`, e instanceof Error ? e.message : e);
    return "failed";
  }
}
