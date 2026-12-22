"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useLocale } from "next-intl";
import { isLocale, LOCALE_COOKIE } from "@/i18n/locales";

/** A person who chose a language on another device finds it here too: the page follows what is saved on their settings. */
export function LocaleSync({ saved }: { saved: string | null }) {
  const current = useLocale();
  const router = useRouter();
  useEffect(() => {
    if (!saved || saved === current || !isLocale(saved)) return;
    document.cookie = `${LOCALE_COOKIE}=${saved}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }, [saved, current, router]);
  return null;
}
