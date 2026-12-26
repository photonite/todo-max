"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { directionOf } from "../../../i18n/locales";
import { smallIconButton } from "@/app/_components/ui/buttons";
import { Icon } from "@/app/_components/ui/icon";

const PARAM = "joined";

/** After someone joins a board they land on it with ?joined=1: say so once, and take the mark off the address. */
export function JoinedToast() {
  const t = useTranslations("boardInvite");
  const d = useTranslations("board");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [shown, setShown] = useState(false);
  // Strict mode runs the effect twice; the second pass must still know the mark was there.
  const joined = useRef(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has(PARAM)) {
      joined.current = true;
      url.searchParams.delete(PARAM);
      router.replace(url.pathname + url.search + url.hash, { scroll: false });
    }
    if (!joined.current) return;
    const show = setTimeout(() => setShown(true), 0);
    const hide = setTimeout(() => setShown(false), 6000);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, [router, pathname]);

  if (!shown) return null;
  const confetti = ["#f7d15c", "#f08aa8", "#7fb5e6", "#7cc48f", "#f4a259", "#b79ae6"];
  return (
    <div role="status" dir={directionOf(locale)} data-testid="joined-toast" className="joined-toast fixed inset-x-3 bottom-6 z-50 mx-auto flex w-fit max-w-md items-center gap-3 rounded-2xl border-2 border-foreground/20 bg-surface py-3 pe-2 ps-4 shadow-xl">
      <span aria-hidden className="joined-confetti">
        {confetti.map((color, i) => <i key={color} style={{ "--c": color, "--i": i } as React.CSSProperties} />)}
      </span>
      <Icon e="🎉" className="joined-party size-9 shrink-0" />
      <span className="flex min-w-0 flex-col">
        <strong className="font-hand text-xl leading-6">{t("joinedTitle")}</strong>
        <span className="text-sm">{t("joined")}</span>
      </span>
      <button type="button" onClick={() => setShown(false)} aria-label={d("dismiss")} data-tooltip={d("dismiss")} className={smallIconButton}>✕</button>
    </div>
  );
}
