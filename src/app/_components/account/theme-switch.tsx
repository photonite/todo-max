"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import * as LineArt from "@/app/_components/art/line";

const MODES = ["system", "light", "dark"] as const;
type Mode = (typeof MODES)[number];

const drawings: Record<Mode, (props: React.SVGProps<SVGSVGElement>) => React.ReactNode> = { system: LineArt.ThemeSystem, light: LineArt.ThemeLight, dark: LineArt.ThemeDark };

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
          {drawings[m]({ className: "size-[22px]" })}
        </button>
      ))}
    </div>
  );
}
