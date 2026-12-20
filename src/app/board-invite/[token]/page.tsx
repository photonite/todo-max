import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { GoogleButton } from "@/app/login/google-button";
import { directionOf } from "@/i18n/locales";
import { createClient } from "@/lib/supabase/server";
import { isBoardId } from "@/lib/todos/boards";
import { Avatar } from "@/app/_components/avatar";
import { Rich } from "@/app/_components/rich";
import { Footer } from "@/app/_components/footer";
import { Wordmark } from "@/app/_components/wordmark";
import { Intro } from "@/app/login/intro";
import { AccountTransitionForm } from "@/app/_components/account-transition-form";
import { acceptBoardShare, declineBoardShare, switchBoardAccount } from "./actions";

export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false, follow: false } };

type Props = { params: Promise<{ token: string }> };
const primary = "w-full rounded-lg bg-foreground px-4 py-2.5 font-medium text-background hover:opacity-90";

export default async function BoardInvitation({ params }: Props) {
  const { token } = await params;
  const t = await getTranslations("boardInvite");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_board_share_preview", { p_token: token });
  if (error || !data || typeof data.state !== "string") throw new Error(t("loadFail"));

  const tagline = (await getTranslations("login"))("tagline");
  const dir = directionOf(await getLocale());
  const shell = (children: React.ReactNode) => (
    <main dir={dir} className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col items-center gap-10 px-4 pt-10 text-center">
      <Wordmark size="lg" tagline={tagline} />
      <section className="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-surface p-6 shadow-lg ring-1 ring-black/10">{children}</section>
      <Intro />
      <Footer />
    </main>
  );
  const path = `/board-invite/${encodeURIComponent(token)}`;
  if (data.state === "signed_out") {
    return shell(<><p>{t("signedOut")}</p><GoogleButton returnTo={path} /></>);
  }
  if (data.state === "wrong_account") {
    return shell(<><p>{t("wrongAccount")}</p><AccountTransitionForm action={switchBoardAccount.bind(null, token)} transition="switch-board" token={token} className={primary}>{t("switch")}</AccountTransitionForm></>);
  }
  if (data.state === "member" && isBoardId(data.board_id)) {
    return shell(<><p>{t("already")}</p><Link className="underline" href={`/b/${data.board_id}`}>{t("open")}</Link></>);
  }
  if (data.state === "available") {
    const board = typeof data.board_name === "string" ? data.board_name : null;
    const owner = typeof data.owner_name === "string" ? data.owner_name : null;
    const color = typeof data.board_color === "string" ? data.board_color : "yellow";
    const surface = typeof data.board_surface === "string" ? data.board_surface : "dots";
    const tint = typeof data.board_tint === "string" ? data.board_tint : "natural";
    const avatar = typeof data.owner_avatar === "string" ? data.owner_avatar : null;
    return shell(
      <>
        {owner && board ? (
          <>
            <p className="flex items-center justify-center gap-2">
              <Avatar name={owner} url={avatar} size={28} />
              <span>{t.rich("shared", { owner, b: (chunks) => <strong>{Children.map(chunks, (chunk) => typeof chunk === "string" ? <Rich text={chunk} /> : chunk)}</strong> })}</span>
            </p>
            <div inert aria-hidden data-surface={surface} data-tint={tint} className="landing-board pinboard-frame flex flex-col items-center gap-4 px-4 py-6">
              <span data-color={color} className="board-title max-w-full text-3xl">
                <span className="board-title-tape" />
                <span dir="auto" className="min-w-0 truncate"><Rich text={board} /></span>
              </span>
              <div className="flex w-full justify-center gap-3">
                {(["yellow", "pink", "blue"] as const).map((c, i) => (
                  <div key={c} data-color={c} className={`note flex h-16 w-1/4 flex-col gap-1.5 p-2 ${["-rotate-3", "rotate-2", "-rotate-1"][i]}`}>
                    <span className="h-1.5 w-3/4 rounded-full bg-current opacity-30" />
                    <span className="h-1.5 w-1/2 rounded-full bg-current opacity-20" />
                  </div>
                ))}
              </div>
            </div>
            <p className="sr-only">{board}</p>
          </>
        ) : (
          <p>{t("invited")}</p>
        )}
        <form action={acceptBoardShare.bind(null, token)}><button className={primary}>{t("accept")}</button></form>
        <form action={declineBoardShare.bind(null, token)}><button className="w-full rounded-lg border border-foreground/20 px-4 py-2.5 font-medium hover:bg-foreground/5">{t("decline")}</button></form>
      </>,
    );
  }
  if (data.state === "unavailable") {
    return shell(<><p>{t("unavailable")}</p><Link className="underline" href="/">{t("home")}</Link></>);
  }
  throw new Error(t("loadFail"));
}
import { Children } from "react";
