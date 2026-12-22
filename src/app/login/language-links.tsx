"use client";

import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { directionOf, LOCALE_COOKIE, LOCALE_NAMES, LOCALES, type Locale } from "@/i18n/locales";

/** The languages as plain links, so a visitor who isn't signed in can read the page in their own. The one in use is not a link. */
export function LanguageLinks() {
  const current = useLocale();
  const router = useRouter();
  const choose = (locale: Locale) => {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = locale;
    router.refresh();
  };
  return (
    <ul data-testid="language-links" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm">
      {LOCALES.map((locale: Locale) => (
        <li key={locale} lang={locale} dir={directionOf(locale)}>
          {locale === current ? (
            <span aria-current="true" className="font-semibold">
              {LOCALE_NAMES[locale]}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => choose(locale)}
              className="inline-flex min-h-9 items-center underline underline-offset-2 hover:no-underline"
            >
              {LOCALE_NAMES[locale]}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
