"use client";

import { useSyncExternalStore } from "react";

const MODES = ["system", "light", "dark"] as const;
type Mode = (typeof MODES)[number];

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
  const mode = useSyncExternalStore(subscribe, current, () => "system" as Mode);
  return (
    <div role="group" aria-label="Color mode" className="grid grid-cols-3 gap-1 rounded-lg bg-foreground/5 p-1">
      {MODES.map((m) => (
        <button key={m} type="button" aria-pressed={m === mode} onClick={() => choose(m)} className={`min-h-10 rounded-md text-xs capitalize ${m === mode ? "bg-surface shadow-sm" : "hover:bg-foreground/5"}`}>
          {m}
        </button>
      ))}
    </div>
  );
}
