"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useLayoutEffect, useState } from "react";
import { FrameMark } from "./frame";
import { useSeen } from "./skeleton";
import type { Frame } from "../../../lib/todos/notes";

type Look = { color?: string; paper?: string | null; frame?: Frame | null; bare?: boolean; loaded?: boolean };
const Shell = createContext<(look: Look) => void>(() => {});

/**
 * The open todo's card. It is on screen the moment the todo is opened, wearing what the board already shows,
 * and stays while its contents load, so only the contents change when they arrive.
 */
export function TodoShell({ children, initial, id }: { children: React.ReactNode; initial?: Look; id?: string }) {
  const path = usePathname();
  const seen = useSeen(id ? `/t/${id}` : path);
  // What the loaded todo says about itself wins; until then the card wears what the board already shows.
  const [loaded, setLook] = useState<Look | null>(null);
  const look: Look = loaded ?? { color: seen?.color ?? initial?.color ?? "yellow", paper: seen ? seen.paper : initial?.paper, frame: (seen?.frame as Frame | undefined) ?? initial?.frame ?? null };
  // Coming up from a subtask, the parent returns from the side; anything else lifts.
  const [up] = useState(() => typeof document !== "undefined" && document.documentElement.dataset.nav === "up");
  // The card was already up while the page was fetched, so it stays put instead of lifting again.
  const [still] = useState(() => typeof document !== "undefined" && document.documentElement.dataset.nav === "opened");
  useEffect(() => {
    delete document.documentElement.dataset.nav;
  }, []);
  // A todo that isn't there is not a card.
  if (look.bare) return <Shell.Provider value={setLook}>{children}</Shell.Provider>;
  return (
    <div
      data-testid={look.loaded ? "todo-screen" : "todo-card"}
      data-color={look.color}
      data-paper={look.paper ?? undefined}
      // A card just written takes the place of the note it was written on.
      data-fresh={seen?.fresh ? "" : undefined}
      className={`note ${up ? "note-back" : still ? "" : "note-lift"} relative flex min-h-dvh w-full flex-col gap-6 !rounded-none px-4 pb-10 lg:min-h-0 lg:max-w-lg lg:!rounded-[3px] lg:px-6`}
    >
      <FrameMark frame={look.frame ?? null} />
      <Shell.Provider value={setLook}>{children}</Shell.Provider>
    </div>
  );
}

/** The loaded todo tells the card how it really looks. */
export function useCardLook(color: string, paper: string | null, frame: Frame | null) {
  const set = useContext(Shell);
  useLayoutEffect(() => set({ color, paper, frame, loaded: true }), [set, color, paper, frame]);
}

/** Takes the card away, for what is shown instead of a todo. */
export function NoCard() {
  const set = useContext(Shell);
  useLayoutEffect(() => set({ bare: true }), [set]);
  return null;
}
