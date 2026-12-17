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
import { Assignees, Count } from "./subtasks";
import { Icon, type IconName } from "./icon";

const statusIcons = { accepted: "🤝", in_progress: "✍️" } as const;

/** An emoji standing in for a line of text, which stays as its tooltip and for screen readers. */
function Mark({ icon, label }: { icon?: IconName; label: string }) {
  if (!icon) return <span className="sr-only">{label}</span>;
  return (
    <span className="flex h-7 min-w-6 items-center justify-center text-base" data-tooltip={label}>
      <Icon e={icon} />
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** One sticky note on the board. */
export function TodoNote({ todo, subtasks, comments, parentTitle, userId }: { todo: Todo; subtasks: Todo[]; comments: number; parentTitle?: string; userId: string }) {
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
  const others = todo.people.slice(1).filter((p) => p.id !== userId);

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
        <Link href={`/t/${todo.id}${todo.parentId ? "?from=board" : ""}`} scroll={false} data-testid="note-link" className="flex min-w-0 flex-1 flex-col gap-1 px-3 pt-4 pb-1 break-words">
          {parentTitle && <span data-testid="note-parent" className="note-muted truncate text-xs">in <Rich text={parentTitle} /></span>}
          <span className="flex items-start gap-1.5">
            <span data-testid="note-owner" className="flex shrink-0" data-tooltip={todo.owner.id === userId ? "You (owner)" : `${todo.owner.name} (owner)`}>
              <Avatar name={todo.owner.name} url={todo.owner.avatar} size={26} />
            </span>
            <span data-testid="note-title" className={`min-w-0 font-hand text-xl leading-7 break-words ${struck ? "line-through decoration-2" : ""}`}><Rich text={todo.title} /></span>
          </span>
          {todo.description && <span className="note-muted line-clamp-2 text-xs"><Rich text={todo.description} /></span>}
          {(todo.subtasks.total > 0 || todo.assignees.length > 0 || comments > 0 || todo.attachments.length > 0) && (
            <span data-testid="note-meta" className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-1">
              <Count subtasks={todo.subtasks} />
              {comments > 0 && (
                <span data-testid="note-comments" className="shrink-0 text-xs whitespace-nowrap tabular-nums" data-tooltip={comments === 1 ? "1 comment" : `${comments} comments`}>
                  <span aria-hidden><Icon e="💬" /> {comments}</span>
                  <span className="sr-only">{comments === 1 ? "1 comment" : `${comments} comments`}</span>
                </span>
              )}
              {todo.attachments.length > 0 && (
                <span data-testid="note-attachments" className="shrink-0 text-xs whitespace-nowrap tabular-nums" data-tooltip={todo.attachments.length === 1 ? "1 attachment" : `${todo.attachments.length} attachments`}>
                  <span aria-hidden><Icon e="📎" /> {todo.attachments.length}</span>
                  <span className="sr-only">{todo.attachments.length === 1 ? "1 attachment" : `${todo.attachments.length} attachments`}</span>
                </span>
              )}
              <Assignees people={todo.assignees} userId={userId} />
            </span>
          )}
        </Link>
        {subtasks.length > 0 && (
          <ul data-testid="note-subtasks" className="flex flex-col px-1">
            {subtasks.slice(0, 4).map((t) => {
              const ticked = t.status === "done" || crossing.has(t.id);
              const theirs = t.assignees.length > 0 && !t.assignees.some((p) => p.id === userId);
              return (
                <li key={t.id} className="flex items-center">
                  <label className={`flex size-8 shrink-0 items-center justify-center ${theirs ? "opacity-40" : "cursor-pointer"}`} data-tooltip={theirs ? `For ${t.assignees.map((p) => p.name).join(", ")}` : undefined}>
                    <Checkbox size={17} aria-label={t.status === "done" ? `Reopen ${t.title}` : `Mark ${t.title} as done`} checked={ticked} disabled={theirs || crossing.has(t.id)} onChange={() => toggle(t)} />
                  </label>
                  <Link href={`/t/${todo.id}${todo.parentId ? "?from=board" : ""}`} scroll={false} tabIndex={-1} className={`min-w-0 flex-1 truncate py-1 font-hand text-sm ${ticked ? "line-through opacity-60" : ""}`}><Rich text={t.title} /></Link>
                </li>
              );
            })}
            {subtasks.length > 4 && <li className="note-muted pl-8 text-xs">+{subtasks.length - 4} more</li>}
          </ul>
        )}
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
