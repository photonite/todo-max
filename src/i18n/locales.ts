export const LOCALES = ["en", "es", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "locale";

/** What each language calls itself, so it can always be recognised in a menu. */
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", es: "Español", ar: "العربية" };

export const isLocale = (value: unknown): value is Locale => typeof value === "string" && (LOCALES as readonly string[]).includes(value);

/** Languages written right to left. */
export const directionOf = (locale: string): "ltr" | "rtl" => (locale === "ar" ? "rtl" : "ltr");

/** The first supported language in an Accept-Language header, by the order the browser lists them. */
export function fromAcceptLanguage(header: string | null | undefined): Locale {
  const wanted = (header ?? "")
    .split(",")
    .map((part, index) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.toLowerCase().split("-")[0], q: q === undefined ? 1 : Number(q) || 0, index };
    })
    .filter((x) => x.tag)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  return wanted.map((x) => x.tag).find(isLocale) ?? DEFAULT_LOCALE;
}

/** Makes a chosen language take effect in the page at once, before the refresh brings the page in it. */
export function applyLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.lang = locale;
}
