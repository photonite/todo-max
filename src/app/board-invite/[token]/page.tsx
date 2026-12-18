import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { GoogleButton } from "@/app/login/google-button";
import { createClient } from "@/lib/supabase/server";
import { isBoardId } from "@/lib/todos/boards";
import { acceptBoardShare, switchBoardAccount } from "./actions";

export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false, follow: false } };

type Props = { params: Promise<{ token: string }> };
const primary = "w-full rounded-lg bg-foreground px-4 py-2.5 font-medium text-background hover:opacity-90";

export default async function BoardInvitation({ params }: Props) {
  const { token } = await params;
  const t = await getTranslations("boardInvite");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_board_share_preview", { p_token: token });
  if (error || !data || typeof data.state !== "string") throw new Error(t("loadFail"));

  const path = `/board-invite/${encodeURIComponent(token)}`;
  if (data.state === "signed_out") {
    return <main className="mx-auto max-w-md space-y-4 p-6"><p>{t("signedOut")}</p><GoogleButton returnTo={path} /></main>;
  }
  if (data.state === "wrong_account") {
    return <main className="mx-auto max-w-md space-y-4 p-6"><p>{t("wrongAccount")}</p><form action={switchBoardAccount.bind(null, token)}><button className={primary}>{t("switch")}</button></form></main>;
  }
  if (data.state === "member" && isBoardId(data.board_id)) {
    return <main className="mx-auto max-w-md space-y-4 p-6"><p>{t("already")}</p><Link className="underline" href={`/b/${data.board_id}`}>{t("open")}</Link></main>;
  }
  if (data.state === "available") {
    return <main className="mx-auto max-w-md space-y-4 p-6"><p>{t("invited")}</p><form action={acceptBoardShare.bind(null, token)}><button className={primary}>{t("accept")}</button></form></main>;
  }
  if (data.state === "unavailable") {
    return <main className="mx-auto max-w-md space-y-4 p-6"><p>{t("unavailable")}</p><Link className="underline" href="/">{t("home")}</Link></main>;
  }
  throw new Error(t("loadFail"));
}
