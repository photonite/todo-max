import { createTranslator } from "next-intl";
import { messagesFor } from "./messages";
import type { Locale } from "./locales";

/** A translator for one area of the messages. Components get theirs from `useTranslations`, code outside components takes one as a parameter. */
export type Translate = (key: string, values?: Record<string, string | number | Date>) => string;

/** The tag `Intl` should use for a language: Arabic keeps Western digits. */
export const intlTag = (locale: string): string => (locale === "ar" ? "ar-u-nu-latn" : locale === "es" ? "es" : "en-US");

/** A translator that works anywhere, for the server, emails and tests. */
export function translatorFor(locale: Locale, namespace: string): Translate {
  const t = createTranslator({ locale, messages: messagesFor(locale) as never, namespace: namespace as never }) as unknown as Translate;
  return (key, values) => t(key, values);
}
