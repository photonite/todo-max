"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useLocale } from "next-intl";
import { isLocale, LOCALE_COOKIE } from "../../../i18n/locales";
import { useOperationOwner } from "@/app/_components/saving/operation-provider";

/** A person who chose a language on another device finds it here too: the page follows what is saved on their settings. */
export function LocaleSync({ saved }: { saved: string | null }) {
  const current = useLocale();
  const router = useRouter();
  const owner = useOperationOwner();
  useEffect(() => {
    if (!saved || saved === current || !isLocale(saved)) return;
    if (
      owner
        .getSnapshot()
        .some(
          (op) =>
            op.scope === "account:locale" &&
            (op.status === "pending" || op.status === "unknown"),
        )
    )
      return;
    document.cookie = `${LOCALE_COOKIE}=${saved}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = saved;
    router.refresh();
  }, [saved, current, owner, router]);
  return null;
}
