"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { LOCALES, LOCALE_NAMES, type Locale } from "@/i18n/locales";
import { useTrackedAction } from "./use-tracked-action";

/** The language choice. Each language is written in itself, so it can be found whatever the page is in. */
export function LanguageSwitch() {
  const t = useTranslations("language");
  const operationsText = useTranslations("formOperations");
  const current = useLocale() as Locale;
  const [chosen, setChosen] = useState<Locale>(current);
  const [seen, setSeen] = useState<Locale>(current);
  const action = useTrackedAction("account");
  if (seen !== current) {
    setSeen(current);
    setChosen(current);
  }
  const choose = (next: Locale) => {
    setChosen(next);
    action.run({
      key: "locale",
      label: t("label"),
      path: "/api/form-saves/account/locale",
      fields: { locale: next },
      order: "account:locale",
      snapshot: { kind: "account-locale", locale: next },
      rejected: t("label"),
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
      {action.pending("locale") && <p role="status" className="mt-1 px-1 text-xs">{operationsText("pending")}</p>}
      {action.error && <p role="alert" className="mt-1 px-1 text-xs text-danger">{action.error}</p>}
    </div>
  );
}
