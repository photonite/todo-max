import en from "../../messages/en.json";
import es from "../../messages/es.json";
import ar from "../../messages/ar.json";
import type { Locale } from "./locales";

type Tree = { [key: string]: string | Tree };

/** The other language over English, so a text with no translation yet is shown in English. */
export function withFallback(base: Tree, own: Tree): Tree {
  const out: Tree = { ...base };
  for (const [key, value] of Object.entries(own)) {
    const mine = out[key];
    out[key] = typeof value === "object" && typeof mine === "object" ? withFallback(mine, value) : value;
  }
  return out;
}

const catalogs: Record<Locale, Tree> = { en, es, ar };

export const messagesFor = (locale: Locale): Tree => (locale === "en" ? en : withFallback(en, catalogs[locale]));
