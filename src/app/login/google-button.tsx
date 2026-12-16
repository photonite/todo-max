"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function GoogleButton() {
  const [failed, setFailed] = useState(false);

  async function signIn() {
    setFailed(false);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) setFailed(true);
  }

  return (
    <>
      <button
        onClick={signIn}
        className="w-full rounded-lg bg-foreground px-4 py-2.5 font-medium text-background hover:opacity-90"
      >
        Continue with Google
      </button>
      {failed && (
        <p role="alert" className="text-sm text-red-600">
          Couldn&apos;t reach Google sign-in. Please try again.
        </p>
      )}
    </>
  );
}
