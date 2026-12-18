import type { createClient } from "@/lib/supabase/server";
import { renderLayout, userText } from "@/lib/email/layout";
import { createTransport } from "@/lib/mail";
import { translatorFor } from "@/i18n/translate";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/locales";
import type { InviteEmailOutcome } from "./invite-email";

export function renderBoardInviteEmail(sender: string, url: string, locale: Locale = DEFAULT_LOCALE) {
  const t = translatorFor(locale, "email");
  const plain = sender.replace(/\s+/g, " ").trim().slice(0, 80) || t("someone");
  const name = userText(plain, 80);
  return {
    subject: t("boardInviteSubject", { sender: plain }),
    ...renderLayout({
      headline: t("boardInviteHeading", { name }),
      picture: "pass",
      note: { title: t("boardInviteNote") },
      main: { label: t("accept"), url },
      footer: t("ignore"),
      locale,
    }),
  };
}

export async function sendBoardInviteEmail(
  supabase: Awaited<ReturnType<typeof createClient>>,
  inviteId: string,
  token: string,
): Promise<InviteEmailOutcome> {
  const { SMTP_URL, MAIL_FROM, APP_URL } = process.env;
  if (!SMTP_URL || !MAIL_FROM || !APP_URL) return "unconfigured";
  try {
    const url = new URL(`/board-invite/${token}`, APP_URL).href;
    const transport = createTransport(SMTP_URL);
    const { data, error } = await supabase.rpc("claim_board_invite_email", { p_invite_id: inviteId });
    if (error) throw new Error(error.message);
    if (data.status === "limited") return "limited";
    if (data.status !== "send") return "failed";
    await transport.sendMail({ from: MAIL_FROM, to: data.email, ...renderBoardInviteEmail(data.sender, url) });
    return "sent";
  } catch (error) {
    console.error(`board invite ${inviteId}: invitation email failed:`, error instanceof Error ? error.message : error);
    return "failed";
  }
}
