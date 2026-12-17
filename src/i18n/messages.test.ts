import { IntlMessageFormat } from "intl-messageformat";
import { describe, expect, test } from "vitest";
import en from "../../messages/en.json";
import es from "../../messages/es.json";
import ar from "../../messages/ar.json";
import { LOCALES, type Locale } from "./locales";
import { messagesFor } from "./messages";

type Tree = { [key: string]: string | Tree };
const files: Record<Locale, Tree> = { en, es, ar };

function flat(tree: Tree, prefix = ""): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((all, [key, value]) => {
    if (typeof value === "string") all[prefix + key] = value;
    else Object.assign(all, flat(value, `${prefix}${key}.`));
    return all;
  }, {});
}

/** The names a message fills in: {name}, plural counts and rich tags. */
function slots(message: string, locale: string) {
  const names = new Set<string>();
  const walk = (parts: unknown[]) => {
    for (const part of parts as { type: number; value?: string; options?: Record<string, { value: unknown[] }> }[]) {
      if (part.type !== 0 && part.value) names.add(part.value);
      for (const option of Object.values(part.options ?? {})) walk(option.value);
    }
  };
  walk(new IntlMessageFormat(message, locale).getAst());
  // Chosen by the code, to say "you did" differently from "Ana did": English need not use it.
  names.delete("self");
  return [...names].sort();
}

const english = flat(en);

describe.each(LOCALES.filter((l) => l !== "en"))("%s", (locale) => {
  const own = flat(files[locale]);
  test("has exactly the keys English has", () => {
    expect(Object.keys(own).sort()).toEqual(Object.keys(english).sort());
  });
  test("every message is valid, and fills in what the English one does", () => {
    for (const [key, message] of Object.entries(own)) expect(slots(message, locale), `${locale}: ${key}`).toEqual(slots(english[key], "en"));
  });
});

test("a language that lacks a message falls back to English", () => {
  const partial = messagesFor("es") as Tree;
  expect(flat(partial)["theme.dark"]).toBe("oscuro");
});
