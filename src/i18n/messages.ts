import en from "../../messages/en.json";
import es from "../../messages/es.json";
import ar from "../../messages/ar.json";
import type { Locale } from "./locales";
import { APP_NAME } from "../lib/brand";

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

/** Writes the product name wherever a text has `{app}`, so no text spells it out. */
export function withAppName(tree: Tree): Tree {
  const out: Tree = {};
  for (const [key, value] of Object.entries(tree)) out[key] = typeof value === "string" ? value.replaceAll("{app}", APP_NAME) : withAppName(value);
  return out;
}

const merged = (locale: Locale): Tree => withAppName(locale === "en" ? en : withFallback(en, catalogs[locale]));
const cache = new Map<Locale, Tree>();

export const messagesFor = (locale: Locale): Tree => {
  const hit = cache.get(locale);
  if (hit) return hit;
  const built = merged(locale);
  cache.set(locale, built);
  return built;
};
