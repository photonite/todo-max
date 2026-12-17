"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";

const MODES = ["system", "light", "dark"] as const;
type Mode = (typeof MODES)[number];

const drawings: Record<Mode, string> = {
  system: "M4 5h16v11H4zM9 20h6M12 16v4",
  light: "M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8ZM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400",
  dark: "M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500Z",
};

const listeners = new Set<() => void>();
function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}
const current = (): Mode => {
  const t = document.documentElement.dataset.theme;
  return t === "light" || t === "dark" ? t : "system";
};

function choose(mode: Mode) {
  if (mode === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = mode;
  try {
    if (mode === "system") localStorage.removeItem("theme");
    else localStorage.setItem("theme", mode);
  } catch {
    // Storage is blocked: the choice lasts until the page is reloaded.
  }
  listeners.forEach((f) => f());
}

export function ThemeSwitch() {
  const t = useTranslations("theme");
  const mode = useSyncExternalStore(subscribe, current, () => "system" as Mode);
  return (
    <div role="group" aria-label={t("label")} className="grid grid-cols-3 gap-1 p-1">
      {MODES.map((m) => (
        <button key={m} type="button" aria-label={t(m)} data-tooltip={t(m)} aria-pressed={m === mode} onClick={() => choose(m)} className={`flex min-h-11 items-center justify-center rounded-lg ${m === mode ? "bg-foreground/10 ring-1 ring-current/30" : "hover:bg-foreground/[0.06]"}`}>
          <svg aria-hidden viewBox="0 0 24 24" className="size-[22px]" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={drawings[m]} /></svg>
        </button>
      ))}
    </div>
  );
}
