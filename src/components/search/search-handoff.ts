"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useSyncExternalStore, useTransition } from "react";
import { loadAllBoards } from "@/app/(app)/search-actions";
import { typedOn } from "./board-search";

export type AllBoards = Awaited<ReturnType<typeof loadAllBoards>>;

// Every board's cards, read while the board's search is typed in, so turning to every board shows them at once.
let pending: Promise<AllBoards | null> | null = null;
let ready: AllBoards | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((f) => f());

/** Starts reading every board, once; a failure leaves the next try to read again. */
export function warmAllBoards() {
  pending ??= loadAllBoards()
    .then((data) => {
      ready = data;
      changed();
      return data;
    })
    .catch(() => (pending = null));
  return pending;
}

/** Read afresh next time, so a later search does not show old cards. */
export function forgetAllBoards() {
  pending = null;
  ready = null;
  changed();
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => void listeners.delete(onChange);
}
/** Every board's cards, once read. */
export const useAllBoards = () => useSyncExternalStore(subscribe, () => ready, () => null);

/** Whether the board's search looks through every board: the address says so, so a reload or a shared link keeps it. */
export const useEverywhere = () => useSearchParams().get("scope") === "all";

// Whether the switch to every board was pushed, so switching back steps back in the history instead of adding to it.
let pushed = false;

/**
 * Turning every board on and off. The search page's address serves the same board page, so the router keeps the header as it
 * is and only the notes below change; turning on waits for every board's cards so they show at once. `board` is the board's
 * key, its id or "default".
 */
export function useSwitchEverywhere() {
  const router = useRouter();
  const [, start] = useTransition();
  return (on: boolean, text: string, board: string) => {
    if (!on) {
      if (pushed) {
        pushed = false;
        router.back();
      } else router.replace(board === "default" ? "/" : `/b/${board}`, { scroll: false });
      return;
    }
    start(async () => {
      await warmAllBoards();
      pushed = true;
      // The words as they are now: typing goes on while every board is read.
      router.push(`/search?${new URLSearchParams({ q: typedOn(board).trim() || text.trim(), scope: "all", from: board })}`, { scroll: false });
    });
  };
}
