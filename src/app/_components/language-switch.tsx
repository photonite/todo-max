"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { LOCALE_COOKIE, LOCALES, LOCALE_NAMES, type Locale } from "@/i18n/locales";
import { postTrackedSave } from "@/lib/form-operations/client-request";
import { useTrackedRouter } from "./fetch-activity";
import { useBackgroundSave } from "./use-background-save";

/** The language choice. Each language is written in itself, so it can be found whatever the page is in. */
export function LanguageSwitch() {
  const t = useTranslations("language");
  const operationsText = useTranslations("formOperations");
  const current = useLocale() as Locale;
  const router = useTrackedRouter();
  const save = useBackgroundSave();
  const [chosen, setChosen] = useState<Locale>(current);
  const [seen, setSeen] = useState<Locale>(current);
  const [error, setError] = useState<string>();
  if (seen !== current) {
    setSeen(current);
    setChosen(current);
  }
  const choose = (next: Locale) => {
    if (next === chosen) return;
    setError(undefined);
    setChosen(next);
    // Apply the cookie immediately so the refreshed page renders the new language at once while user_settings saves in the background.
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    router.refresh();
    const authErr = operationsText("authenticationError");
    save({
      scope: "account:locale",
      label: t("label"),
      order: "account:locale",
      snapshot: { kind: "account-locale", locale: next },
      repeatable: true,
      authenticationError: authErr,
      send: async (token) => {
        const body = new FormData();
        body.set("locale", next);
        const response = await postTrackedSave("/api/form-saves/account/locale", token, next, body);
        if (response.status === 401) return { status: "failed", error: authErr };
        if (response.status >= 400 && response.status < 500) return { status: "failed", error: t("label") };
        if (!response.ok) return { status: "unknown" };
        return { status: "succeeded", value: undefined };
      },
      after: (outcome) => {
        if (outcome.status === "failed") setError(outcome.error);
        else if (outcome.status === "unknown") setError(operationsText("unknown"));
      },
    });
  };
  return (
    <div role="group" aria-label={t("label")} className="p-2">
      <p className="mb-1 px-1 text-xs note-muted">{t("label")}</p>
      <div className="grid grid-cols-3 gap-1">
        {LOCALES.map((l) => (
          <button key={l} type="button" lang={l} aria-pressed={l === chosen} onClick={() => choose(l)} className="flex min-h-11 items-center justify-center rounded-lg px-1 text-sm hover:bg-foreground/[0.07] aria-pressed:bg-foreground/[0.12] aria-pressed:font-bold aria-pressed:ring-2 aria-pressed:ring-foreground/40">
            {LOCALE_NAMES[l]}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-1 px-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
