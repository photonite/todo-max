"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { setStatus } from "../actions";
import { reopenTarget, sharingLabel, statusLabels, type Todo } from "@/lib/todos/view";
import { DueDate } from "./due-date";

export function TodoListRow({ todo, userId }: { todo: Todo; userId: string }) {
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const done = todo.status === "done";

  function toggle() {
    setFailed(false);
    startTransition(async () => {
      try {
        await setStatus(todo.id, done ? reopenTarget(todo) : "done");
      } catch (e) {
        if (e && typeof e === "object" && "digest" in e && String(e.digest).startsWith("NEXT_REDIRECT")) throw e;
        setFailed(true);
      }
    });
  }

  const label = sharingLabel(todo, userId);
  const details = [
    todo.status !== "open" && <span key="status">{statusLabels[todo.status]}</span>,
    todo.due_date && <DueDate key="due" date={todo.due_date} status={todo.status} />,
    label && <span key="people">{label}</span>,
  ].filter(Boolean);

  return (
    <li data-testid="todo" className="rounded-xl border border-foreground/15">
      <div className="flex items-stretch">
        <label data-testid="complete" className="flex w-12 min-w-11 shrink-0 cursor-pointer items-center justify-center">
          <input
            type="checkbox"
            className="size-5"
            aria-label={done ? `Reopen ${todo.title}` : `Mark ${todo.title} as done`}
            checked={done}
            disabled={pending}
            onChange={toggle}
          />
        </label>
        <Link href={`/t/${todo.id}`} scroll={false} className="flex min-h-14 min-w-0 flex-1 items-center gap-2 rounded-r-xl py-2 pr-3 hover:bg-foreground/5">
          <span className="min-w-0 flex-1 break-words">
            <span className={`block ${done ? "line-through opacity-60" : "font-medium"}`}>{todo.title}</span>
            {details.length > 0 && (
              <span className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-foreground/60">{details}</span>
            )}
          </span>
          {todo.pinned && (
            <>
              <span aria-hidden className="shrink-0 opacity-60">★</span>
              <span className="sr-only">Pinned</span>
            </>
          )}
        </Link>
      </div>
      {failed && <p role="alert" className="px-3 pb-2 text-sm text-red-600">Something went wrong. Please try again.</p>}
    </li>
  );
}
