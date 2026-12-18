"use client";

import { useLayoutEffect } from "react";

// The board that was last on screen, kept across the page being replaced.
let last: string | null | undefined;

/** Starts a board at its top when it is not the one that was on screen. Coming back to the same board, such as closing a note, keeps the place. */
export function ScrollTop({ board }: { board: string | null }) {
  useLayoutEffect(() => {
    if (last !== undefined && last !== board) window.scrollTo({ top: 0, behavior: "instant" });
    last = board;
  }, [board]);
  return null;
}
