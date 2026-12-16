import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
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

async function Share({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();
  const [{ data, error }, { data: auth }] = await Promise.all([
    supabase.rpc("get_share_preview", { p_token: token }),
    supabase.auth.getUser(),
  ]);
  if (error) throw new Error("Couldn't load this link.");

  const preview = data as Preview;
  const path = `/s/${token}`;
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
          <p className="text-lg font-medium break-words">{preview.title}</p>
          <p>{preview.state === "owner" ? "This is your todo. Send this link to the person you want to share it with." : "You've already accepted this todo."}</p>
          <Link href="/" className="underline">Go to your todos</Link>
        </>
      );
    case "available":
      return (
        <>
          <p><strong>{preview.sender}</strong> wants to share a todo with you</p>
          <div className="rounded-xl border border-foreground/15 p-4 break-words">
            <p className="text-lg font-medium">{preview.title}</p>
            {preview.description && <p className="mt-2 text-left text-sm whitespace-pre-wrap opacity-70">{preview.description}</p>}
            {preview.due_date && <p className="mt-2 text-xs opacity-60">Due {formatDueDate(preview.due_date)}</p>}
          </div>
          {auth.user ? (
            <Respond accept={acceptShare.bind(null, token)} reject={rejectShare.bind(null, token)} />
          ) : (
            <GoogleButton returnTo={path} />
          )}
        </>
      );
  }
}

export default function SharePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xs flex-col justify-center gap-4 text-center">
      <h1 className="text-3xl font-semibold">todo-max</h1>
      <Suspense fallback={<p className="opacity-70">Loading...</p>}>
        <Share params={params} />
      </Suspense>
    </main>
  );
}
