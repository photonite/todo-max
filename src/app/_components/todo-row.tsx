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
import { Rich } from "./rich";

const statusIcons = { accepted: "🤝", in_progress: "✍️" } as const;

/** An emoji standing in for a line of text, which stays as its tooltip and for screen readers. */
function Mark({ icon, label }: { icon?: string; label: string }) {
  if (!icon) return <span className="sr-only">{label}</span>;
  return (
    <span className="flex h-7 min-w-6 items-center justify-center text-base" data-tooltip={label}>
      <span aria-hidden>{icon}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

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
  const others = todo.members.filter((p) => p.id !== userId);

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
          <span className="flex items-start gap-1.5">
            <span data-testid="note-owner" className="flex shrink-0" data-tooltip={todo.owner.id === userId ? "You (owner)" : `${todo.owner.name} (owner)`}>
              <Avatar name={todo.owner.name} url={todo.owner.avatar} size={26} />
            </span>
            <span className={`min-w-0 font-hand text-xl leading-7 break-words ${struck ? "line-through decoration-2" : ""}`}><Rich text={todo.title} /></span>
          </span>
          {todo.description && <span className="note-muted line-clamp-2 text-xs"><Rich text={todo.description} /></span>}
        </Link>
        <div className="flex items-center pr-3">
          <label data-testid="complete" className="flex size-12 shrink-0 cursor-pointer items-center justify-center">
            <Checkbox
              aria-label={done ? `Reopen ${todo.title}` : `Mark ${todo.title} as done`}
              checked={struck}
              disabled={isCrossing}
              onChange={() => toggle(todo, 600)}
            />
          </label>
          {(todo.status === "accepted" || todo.status === "in_progress") && <Mark icon={statusIcons[todo.status]} label={statusLabels[todo.status]} />}
          {/* Who it's from or shared with is already said by the faces. */}
          {label && <Mark icon={label === "Waiting for someone to join" ? "⏳" : label === "Invite declined" ? "🚫" : undefined} label={label} />}
          {others.length > 0 && (
            <span className="flex items-center -space-x-1.5">
              {others.slice(0, 3).map((p) => <Avatar key={p.id} name={p.name} url={p.avatar} size={26} />)}
              {others.length > 3 && <span className="pl-2.5 text-xs">+{others.length - 3}</span>}
            </span>
          )}
          {todo.due_date && (
            <span data-testid="note-due" className="note-muted ml-auto shrink-0 pl-1 text-xs leading-none whitespace-nowrap">
              <DueDate date={todo.due_date} status={todo.status} compact />
            </span>
          )}
        </div>
      </div>
    </li>
  );
}
