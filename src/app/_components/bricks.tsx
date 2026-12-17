"use client";

import { useLayoutEffect, useRef } from "react";

// Rows this fine let a note take just the height it needs.
const ROW = 4;

/** A grid of notes laid like bricks: each one sits right under the one above it, whatever its neighbours' height. */
export function Bricks({ children }: { children: React.ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const ul = list.current;
    if (!ul) return;
    const fit = (li: HTMLElement) => {
      // Not laid out: hidden by a filter, or inside a closed section.
      if (!li.offsetHeight) return;
      li.style.gridRowEnd = `span ${Math.ceil((li.offsetHeight + parseFloat(getComputedStyle(li).marginBottom)) / ROW)}`;
    };
    const sizes = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target as HTMLElement)));
    const watch = () => {
      sizes.disconnect();
      for (const li of ul.children) {
        fit(li as HTMLElement);
        sizes.observe(li);
      }
    };
    watch();
    ul.dataset.bricks = "";
    const added = new MutationObserver(watch);
    added.observe(ul, { childList: true });
    return () => {
      sizes.disconnect();
      added.disconnect();
    };
  }, []);
  return (
    <ul ref={list} className="bricks grid grid-cols-2 items-start gap-x-5 gap-y-8 pt-3 sm:grid-cols-3 sm:gap-x-8 sm:gap-y-9 lg:grid-cols-4">
      {children}
    </ul>
  );
}
