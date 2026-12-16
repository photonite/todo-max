"use client";

import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { useEffect } from "react";
import { CompletionProvider } from "./completion";

/**
 * The board, and the open todo if there is one: its note lifted over the board when
 * there's room, full screen when there isn't. The board stays rendered, so it keeps its scroll.
 */
export function AppFrame({ list, children }: { list: React.ReactNode; children: React.ReactNode }) {
  const router = useRouter();
  const open = useSelectedLayoutSegment() === "t";

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      // Escape belongs to a sheet, a menu or a field first.
      if (document.querySelector("dialog[open], :popover-open:not([data-tooltip-layer])")) return;
      if (e.target instanceof Element && e.target.closest("input:not([type=checkbox]), textarea")) return;
      router.push("/", { scroll: false });
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, router]);

  return (
    <CompletionProvider>
      <main inert={open} className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-6 px-4 pt-6 pb-2">
        {list}
      </main>
      <aside
        data-testid="detail"
        onClick={(e) => {
          if (e.target === e.currentTarget) router.push("/", { scroll: false });
        }}
        className={open ? "fixed inset-0 z-30 overflow-y-auto overscroll-contain bg-background lg:flex lg:items-start lg:justify-center lg:bg-black/45 lg:px-4 lg:py-16" : "hidden"}
      >
        {children}
      </aside>
    </CompletionProvider>
  );
}
