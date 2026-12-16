"use client";

import { useState } from "react";
import { changedText, sentence, type ActivityRow } from "@/lib/todos/activity";
import type { Profiles } from "@/lib/todos/view";
import { Avatar } from "./avatar";

const FIRST = 3;
const PAGE = 5;

function Entry({ row, userId, avatar }: { row: ActivityRow; userId: string; avatar: string | null }) {
  const text = changedText(row);
  return (
    <li data-testid="activity-entry" data-kind={row.kind} className="flex gap-2">
      {row.actor_name ? (
        <Avatar name={row.actor_name} url={avatar} />
      ) : (
        <span aria-hidden className="size-7 shrink-0 rounded-full bg-foreground/10" />
      )}
      <div className="min-w-0 flex-1 pt-1">
        <p className="break-words">{sentence(row, userId)}</p>
        <time className="note-muted text-xs" dateTime={row.created_at} suppressHydrationWarning>
          {new Date(row.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
        </time>
        {text && (
          <details className="text-xs">
            <summary className="flex min-h-11 cursor-pointer items-center underline">Show changes</summary>
            <div className="rounded-md bg-foreground/5 p-2 break-words">
              <p className="note-muted whitespace-pre-wrap line-through">{text.previous}</p>
              <p className="mt-1 whitespace-pre-wrap">{text.next}</p>
            </div>
          </details>
        )}
      </div>
    </li>
  );
}

/** What has happened on the todo, newest first. */
export function Activity({ rows, userId, avatars, children }: { rows: ActivityRow[]; userId: string; avatars: Profiles; children: React.ReactNode }) {
  const [shown, setShown] = useState(FIRST);
  const older = Math.min(PAGE, rows.length - shown);
  const more = "note-muted flex min-h-11 flex-1 items-center justify-center rounded-lg hover:bg-foreground/10";
  return (
    <section data-testid="activity" aria-label="Activity" className="rounded-xl bg-foreground/5 p-4 text-sm">
      {children}
      {rows.length === 0 ? (
        <p className="note-muted">No activity yet</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {rows.slice(0, shown).map((row) => (
            <Entry key={row.id} row={row} userId={userId} avatar={(row.actor_id && avatars.get(row.actor_id)?.avatar) || null} />
          ))}
        </ol>
      )}
      {rows.length > FIRST && (
        <div className="mt-2 flex gap-2">
          {older > 0 && (
            <button type="button" className={more} onClick={() => setShown(shown + older)}>
              Show {older} older
            </button>
          )}
          {shown > FIRST && (
            <button type="button" className={more} onClick={() => setShown(FIRST)}>
              Show less
            </button>
          )}
        </div>
      )}
    </section>
  );
}
