import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { directionOf } from "@/i18n/locales";
import { intlTag } from "@/i18n/translate";
import { InviteSkeleton } from "../../_components/skeleton";
import { GoogleButton } from "@/app/login/google-button";
import { acceptShare, rejectShare, switchAccount } from "@/app/actions";
import { createClient } from "@/lib/supabase/server";
import { formatDueDate } from "@/lib/todos/order";
import { Respond } from "./respond";
import { Wordmark } from "../../_components/wordmark";
import { Footer } from "../../_components/footer";
import { Intro } from "@/app/login/intro";
import { Rich } from "@/app/_components/rich";
import { AccountTransitionForm } from "@/app/_components/account-transition-form";

// The token is in the URL: keep it out of Referer headers and search indexes.
export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false, follow: false } };

type Preview =
  | { state: "unavailable" | "invite_signed_out" | "declined" }
  | { state: "invite_wrong_account"; masked_email: string }
  | { state: "owner" | "accepted_by_you"; title: string }
  | { state: "available"; title: string; sender: string; description?: string | null; due_date?: string | null };

const primary = "w-full rounded-lg bg-foreground px-4 py-2.5 font-medium text-background hover:opacity-90";

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

async function Share({ params, searchParams }: Props) {
  const t = await getTranslations("share");
  const tag = intlTag(await getLocale());
  const { token } = await params;
  const declining = (await searchParams).do === "decline";
  const supabase = await createClient();
  const [{ data, error }, { data: auth }] = await Promise.all([
    supabase.rpc("get_share_preview", { p_token: token }),
    supabase.auth.getUser(),
  ]);
  if (error) throw new Error(t("loadFail"));

  const preview = data as Preview;
  const path = `/s/${token}${declining ? "?do=decline" : ""}`;
  switch (preview.state) {
    case "unavailable":
      return (
        <>
          <p>{t("unavailable")}</p>
          <Link href="/" className="underline">{t("goTodos")}</Link>
        </>
      );
    case "declined":
      return (
        <>
          <p>{t("rejected")}</p>
          <Link href="/" className="underline">{t("goTodos")}</Link>
        </>
      );
    case "invite_signed_out":
      return (
        <>
          <p>{t("signedOut")}</p>
          <GoogleButton returnTo={path} />
        </>
      );
    case "invite_wrong_account":
      return (
        <>
          <p>
            {t.rich("wrongAccount", { masked: preview.masked_email, email: auth.user?.email ?? "", b: (chunks) => <strong className="break-all">{chunks}</strong> })}
          </p>
          <AccountTransitionForm action={switchAccount.bind(null, token)} transition="switch-todo" token={token} className={primary}>
            {t("switch")}
          </AccountTransitionForm>
        </>
      );
    case "owner":
    case "accepted_by_you":
      return (
        <>
          <p className="font-hand text-2xl break-words"><Rich text={preview.title} /></p>
          <p>{preview.state === "owner" ? t("yours") : t("already")}</p>
          <Link href="/" className="underline">{t("goTodos")}</Link>
        </>
      );
    case "available":
      return (
        <>
          <p>{t.rich("wants", { sender: preview.sender, b: (chunks) => <strong>{Children.map(chunks, (chunk) => typeof chunk === "string" ? <Rich text={chunk} /> : chunk)}</strong> })}</p>
          <div data-color="yellow" className="note -rotate-1 p-5 break-words">
            <p className="font-hand text-2xl"><Rich text={preview.title} /></p>
            {preview.description && <p className="mt-2 text-start text-sm whitespace-pre-wrap"><Rich text={preview.description} /></p>}
            {preview.due_date && <p className="note-muted mt-2 text-xs">{t("due", { date: formatDueDate(preview.due_date, tag) })}</p>}
          </div>
          {auth.user ? (
            <Respond accept={acceptShare.bind(null, token)} reject={rejectShare.bind(null, token)} declining={declining} />
          ) : (
            <GoogleButton returnTo={path} />
          )}
        </>
      );
  }
}

export default async function SharePage(props: Props) {
  const tagline = (await getTranslations("login"))("tagline");
  const dir = directionOf(await getLocale());
  return (
    <main dir={dir} className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col items-center gap-10 px-4 pt-10 text-center">
      <Wordmark size="lg" tagline={tagline} />
      <section className="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-surface p-6 shadow-lg ring-1 ring-black/10">
        <Suspense fallback={<InviteSkeleton />}>
          <Share {...props} />
        </Suspense>
      </section>
      <Intro />
      <Footer />
    </main>
  );
}
import { Children } from "react";
