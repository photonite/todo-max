"use client";

import { useEffect } from "react";
import { useLocale } from "next-intl";
import { rememberLocale } from "../actions";

/** A person who chose a language on another device finds it here too: the page follows what is saved on their settings. */
export function LocaleSync({ saved }: { saved: string | null }) {
  const current = useLocale();
  useEffect(() => {
    if (saved && saved !== current) void rememberLocale(saved);
  }, [saved, current]);
  return null;
}
