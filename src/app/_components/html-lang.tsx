"use client";

import { useLayoutEffect } from "react";
import { useLocale } from "next-intl";

/**
 * Keeps the page's language in step with the language in use. The page is written before the language is known, and a language chosen
 * while it is open (or saved on another device) arrives without a reload. The layout stays the same in every language: only text that reads
 * right to left is turned, where it is written.
 */
export function HtmlLang() {
  const locale = useLocale();
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.lang = locale;
  }, [locale]);
  return null;
}
