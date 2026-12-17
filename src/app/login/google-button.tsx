"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { RETURN_COOKIE } from "@/lib/sharing/return-path";
import { createClient } from "@/lib/supabase/client";

function rememberReturnPath(path: string) {
  document.cookie = `${RETURN_COOKIE}=${path}; Max-Age=600; Path=/; SameSite=Lax`;
}

export function GoogleButton({ returnTo }: { returnTo?: string }) {
  const t = useTranslations("login");
  const [failed, setFailed] = useState(false);

  async function signIn() {
    setFailed(false);
    if (returnTo) rememberReturnPath(returnTo);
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
        {t("continue")}
      </button>
      {failed && (
        <p role="alert" className="text-sm text-red-600">
          {t("googleFailed")}
        </p>
      )}
    </>
  );
}
