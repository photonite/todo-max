"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { tilt } from "@/lib/todos/notes";
import { sharingLabel, type Todo } from "@/lib/todos/view";
import { statusLabels } from "@/lib/todos/view";
import { Avatar } from "./avatar";
import { Checkbox } from "./checkbox";
import { useCompletion } from "./completion";
import { DueDate } from "./due-date";

/** One sticky note on the board. */
export function TodoNote({ todo, userId }: { todo: Todo; userId: string }) {
  const { crossing, toggle } = useCompletion();
  const item = useRef<HTMLLIElement>(null);
  const isCrossing = crossing.has(todo.id);
  const done = todo.status === "done";
  const struck = done || isCrossing;

  useLayoutEffect(() => {
    // Only a note that was just written drops on. The rest are already on the board.
    if (Date.now() - Date.parse(todo.created_at) < 5000) item.current?.classList.add("note-drop");
  }, [todo.created_at]);

  const label = sharingLabel(todo, userId);
  const others = [todo.owner, ...todo.members].filter((p) => p.id !== userId);

  return (
    <li ref={item} data-testid="todo" className={isCrossing ? "note-crossing" : ""}>
      <div
        data-color={todo.color}
        data-paper={todo.paper}
        data-testid="note"
        className="note tilt relative flex min-h-40 flex-col"
        style={{ "--tilt": `${tilt(todo.id)}deg` } as React.CSSProperties}
      >
        {todo.pinned && (
          <>
            <span aria-hidden data-testid="pushpin" className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 text-2xl drop-shadow">📌</span>
            <span className="sr-only">Pinned</span>
          </>
        )}
        <Link href={`/t/${todo.id}`} scroll={false} className="flex min-w-0 flex-1 flex-col gap-1 px-3 pt-4 pb-1 break-words">
          <span className={`font-hand text-xl leading-7 ${struck ? "line-through decoration-2" : ""}`}>{todo.title}</span>
          {todo.description && <span className="note-muted line-clamp-2 text-xs">{todo.description}</span>}
          <span className="note-muted mt-auto flex flex-col text-xs">
            {todo.status !== "open" && <span>{statusLabels[todo.status]}</span>}
            {todo.due_date && <DueDate date={todo.due_date} status={todo.status} />}
            {label && <span>{label}</span>}
          </span>
        </Link>
        <div className="flex items-center justify-between pr-3">
          <label data-testid="complete" className="flex size-12 cursor-pointer items-center justify-center">
            <Checkbox
              aria-label={done ? `Reopen ${todo.title}` : `Mark ${todo.title} as done`}
              checked={struck}
              disabled={isCrossing}
              onChange={() => toggle(todo, 600)}
            />
          </label>
          {others.length > 0 && (
            <span className="flex items-center -space-x-1.5">
              {others.slice(0, 3).map((p) => <Avatar key={p.id} name={p.name} url={p.avatar} size={26} />)}
              {others.length > 3 && <span className="pl-2.5 text-xs">+{others.length - 3}</span>}
            </span>
          )}
        </div>
      </div>
    </li>
  );
}
