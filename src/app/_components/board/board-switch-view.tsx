"use client";

import { BoardPeople } from "./board-name";
import { useSwitchShown, useSwitchTarget } from "./board-switch";
import { NotesSkeleton } from "@/app/_components/card/skeleton";

/** The backdrop surface layer behind the board; crossfades to the target board declaratively and reverts cleanly on timeout or failure. */
export function BoardSurface({ surface, tint, shared }: { surface: string; tint: string; shared?: boolean }) {
  const switching = useSwitchTarget();
  const baseShared = !!shared;
  const differs = !!switching && (switching.surface !== surface || switching.tint !== tint || switching.shared !== baseShared);
  return (
    <>
      <div
        aria-hidden
        data-testid={differs ? "surface-under" : "surface"}
        data-surface={surface}
        data-tint={tint}
        data-shared={baseShared || undefined}
        className="surface-layer"
      />
      {differs && (
        <div
          key={`${switching.surface}:${switching.tint}:${switching.shared}`}
          aria-hidden
          data-testid="surface"
          data-surface={switching.surface}
          data-tint={switching.tint}
          data-shared={switching.shared || undefined}
          className="surface-layer surface-enter"
        />
      )}
    </>
  );
}

/** Keeps the board body between header and footer, smoothly swapping notes, people tags, and empty states for matching placeholders during a slow switch. */
export function BoardBody({ children }: { children: React.ReactNode }) {
  const target = useSwitchTarget();
  const shown = useSwitchShown();
  const showNotes = shown && target?.count !== 0;
  const showPeople = shown && !!target?.shared && !!target?.id;
  return (
    <>
      <div className={shown ? "hidden" : "contents"}>{children}</div>
      {showPeople && <BoardPeople boardId={target.id!} people={target.people ?? []} inert className="notes-enter" />}
      {showNotes && <NotesSkeleton immediate colors={target?.colors} />}
    </>
  );
}
