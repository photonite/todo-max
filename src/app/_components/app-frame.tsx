"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { useSyncExternalStore } from "react";

const WIDE = "(min-width: 64rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * The list, and the open todo if there is one: beside the list when there's room,
 * over it when there isn't. The list stays rendered either way, so it keeps its scroll.
 */
export function AppFrame({ list, children }: { list: React.ReactNode; children: React.ReactNode }) {
  const open = useSelectedLayoutSegment() === "t";
  const wide = useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => true);

  return (
    <div className={`mx-auto w-full px-4 ${open ? "max-w-5xl lg:grid lg:grid-cols-2 lg:gap-8" : "max-w-xl"}`}>
      <main inert={open && !wide} className="mx-auto flex w-full max-w-xl flex-col gap-6 pt-6 pb-28">
        {list}
      </main>
      <aside
        data-testid="detail"
        className={open ? "fixed inset-0 z-30 overflow-y-auto overscroll-contain bg-background px-4 pb-10 lg:sticky lg:inset-auto lg:top-6 lg:z-auto lg:my-6 lg:max-h-[calc(100dvh-3rem)] lg:self-start lg:rounded-xl lg:border lg:border-foreground/15" : "hidden"}
      >
        {children}
      </aside>
    </div>
  );
}
