import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { InviteSkeleton } from "../../_components/skeleton";
import { GoogleButton } from "@/app/login/google-button";
import { acceptShare, rejectShare, switchAccount } from "@/app/actions";
import { createClient } from "@/lib/supabase/server";
import { formatDueDate } from "@/lib/todos/order";
import { Respond } from "./respond";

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
  const { token } = await params;
  const declining = (await searchParams).do === "decline";
  const supabase = await createClient();
  const [{ data, error }, { data: auth }] = await Promise.all([
    supabase.rpc("get_share_preview", { p_token: token }),
    supabase.auth.getUser(),
  ]);
  if (error) throw new Error("Couldn't load this link.");

  const preview = data as Preview;
  const path = `/s/${token}${declining ? "?do=decline" : ""}`;
  switch (preview.state) {
    case "unavailable":
      return (
        <>
          <p>This link is no longer available.</p>
          <Link href="/" className="underline">Go to your todos</Link>
        </>
      );
    case "declined":
      return (
        <>
          <p>You rejected this todo.</p>
          <Link href="/" className="underline">Go to your todos</Link>
        </>
      );
    case "invite_signed_out":
      return (
        <>
          <p>You&apos;ve been invited to a todo. Sign in to see it.</p>
          <GoogleButton returnTo={path} />
        </>
      );
    case "invite_wrong_account":
      return (
        <>
          <p>
            This invite is for <strong>{preview.masked_email}</strong>, but you&apos;re signed in as{" "}
            <strong className="break-all">{auth.user?.email}</strong>.
          </p>
          <form action={switchAccount.bind(null, token)}>
            <button className={primary}>Switch account</button>
          </form>
        </>
      );
    case "owner":
    case "accepted_by_you":
      return (
        <>
          <p className="font-hand text-2xl break-words">{preview.title}</p>
          <p>{preview.state === "owner" ? "This is your todo. Send this link to the people you want on it." : "You're already on this todo."}</p>
          <Link href="/" className="underline">Go to your todos</Link>
        </>
      );
    case "available":
      return (
        <>
          <p><strong>{preview.sender}</strong> wants to share a todo with you</p>
          <div data-color="yellow" className="note -rotate-1 p-5 break-words">
            <p className="font-hand text-2xl">{preview.title}</p>
            {preview.description && <p className="mt-2 text-left text-sm whitespace-pre-wrap">{preview.description}</p>}
            {preview.due_date && <p className="note-muted mt-2 text-xs">Due {formatDueDate(preview.due_date)}</p>}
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

export default function SharePage(props: Props) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xs flex-col justify-center gap-4 py-10 text-center">
      <h1 className="font-hand text-4xl font-bold">todo-max</h1>
      <Suspense fallback={<InviteSkeleton />}>
        <Share {...props} />
      </Suspense>
    </main>
  );
}
