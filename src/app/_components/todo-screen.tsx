"use client";

import Link from "next/link";
import { useCallback, useState, useTransition } from "react";
import { deleteTodo, leaveTodo, setPinned, setStatus, updateDescription, updateTodo } from "../actions";
import { statusHelp, statusLabels, type Todo } from "@/lib/todos/view";
import type { Suggestion } from "@/lib/sharing/suggestions";
import { Avatar } from "./avatar";
import { Checkbox } from "./checkbox";
import { useCompletion } from "./completion";
import { DueDate } from "./due-date";
import { PeoplePanel } from "./people-panel";
import { Sheet, useSheet } from "./sheet";
import { TodoForm } from "./todo-form";

const button = "flex min-h-11 items-center justify-center rounded-lg px-4 text-sm hover:bg-foreground/10 disabled:opacity-50";
const icon = "flex size-11 items-center justify-center rounded-lg hover:bg-foreground/10 disabled:opacity-50";

export function TodoScreen({ todo, suggestions, user }: { todo: Todo; suggestions: Suggestion[]; user: { id: string; email: string } }) {
  const [mode, setMode] = useState<"view" | "edit" | "delete" | "leave">("view");
  const [people, setPeople] = useSheet();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const { crossing, toggle } = useCompletion();
  const close = useCallback(() => setMode("view"), []);
  const closePeople = useCallback(() => setPeople(false), [setPeople]);

  function run(action: () => Promise<void>) {
    setError(undefined);
    startTransition(async () => {
      try {
        await action();
        setMode("view");
      } catch (e) {
        if (e && typeof e === "object" && "digest" in e && String(e.digest).startsWith("NEXT_REDIRECT")) throw e;
        setError("Something went wrong. Please try again.");
      }
    });
  }

  const done = todo.status === "done";
  const struck = done || crossing.has(todo.id);
  const owner = todo.role === "owner";
  return (
    <div
      data-testid="todo-screen"
      data-color={todo.color}
      data-paper={todo.paper}
      className="note note-lift flex min-h-dvh w-full flex-col gap-6 !rounded-none px-4 pb-10 lg:min-h-0 lg:max-w-lg lg:!rounded-[3px] lg:px-6"
    >
      <div className="sticky top-0 z-10 -mx-2 flex items-center justify-between bg-[var(--note)] py-2">
        <Link href="/" scroll={false} className={icon} aria-label="Back to your todos" data-tooltip="Back">
          <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg>
        </Link>
        <button type="button" className={icon} disabled={pending} aria-label={todo.pinned ? "Unpin" : "Pin"} data-tooltip={todo.pinned ? "Unpin" : "Pin"} data-tooltip-side="left" onClick={() => run(() => setPinned(todo.id, !todo.pinned))}>
          <span aria-hidden className={`text-xl ${todo.pinned ? "drop-shadow" : "opacity-40 grayscale"}`}>📌</span>
        </button>
      </div>

      {mode === "edit" ? (
        <div>
          {!owner && <h2 className="mb-2 font-hand text-2xl break-words">{todo.title}</h2>}
          <TodoForm
            action={(owner ? updateTodo : updateDescription).bind(null, todo.id)}
            initial={{ title: todo.title, description: todo.description ?? "", dueDate: todo.due_date ?? "", color: todo.color, paper: todo.paper }}
            version={todo.descriptionVersion}
            descriptionOnly={!owner}
            submitLabel="Save"
            onSaved={close}
            onCancel={close}
          />
        </div>
      ) : (
        <>
          <div className="flex items-start gap-1">
            <label className="-ml-3 flex size-11 shrink-0 cursor-pointer items-center justify-center">
              <Checkbox
                size={30}
                aria-label={done ? `Reopen ${todo.title}` : `Mark ${todo.title} as done`}
                checked={struck}
                disabled={pending || crossing.has(todo.id)}
                onChange={() => toggle(todo)}
              />
            </label>
            <div className="min-w-0 flex-1 pt-1">
              <h2 className={`font-hand text-2xl leading-9 break-words ${struck ? "line-through decoration-2" : ""}`}>{todo.title}</h2>
              <p className="note-muted mt-1 flex flex-wrap gap-x-3 text-sm">
                <span data-testid="status" className="font-medium">{statusLabels[todo.status]}</span>
                {todo.due_date && <DueDate date={todo.due_date} status={todo.status} />}
              </p>
              <p data-testid="status-help" className="note-muted mt-0.5 text-xs">{statusHelp(todo)}</p>
            </div>
          </div>

          {!owner && todo.status === "accepted" && (
            <button className={`${button} bg-foreground/90 font-medium text-[var(--note)] hover:bg-foreground`} disabled={pending} onClick={() => run(() => setStatus(todo.id, "in_progress"))}>
              Start
            </button>
          )}

          {todo.description ? (
            <p data-testid="description" className="break-words whitespace-pre-wrap">{todo.description}</p>
          ) : (
            <p className="note-muted text-sm">No description</p>
          )}
          <div className="-mt-3">
            <button className={`${button} -ml-4 underline`} disabled={pending} onClick={() => setMode("edit")}>
              {owner ? "Edit" : "Edit description"}
            </button>
          </div>

          <section data-testid="people-section" className="border-t border-foreground/15 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">People</h3>
              {owner && (
                <button className={button} disabled={pending} onClick={() => setPeople(true)}>
                  {todo.members.length || todo.invites.length || todo.linkOn ? "Manage" : "Share"}
                </button>
              )}
            </div>
            <ul className="flex flex-col gap-2 text-sm">
              <li className="flex items-center gap-2">
                <Avatar name={todo.owner.name} url={todo.owner.avatar} />
                <span className="min-w-0 break-words">{owner ? "You" : todo.owner.name} <span className="note-muted">· owner</span></span>
              </li>
              {todo.members.map((m) => (
                <li key={m.id} data-testid="person" className="flex items-center gap-2">
                  <Avatar name={m.name} url={m.avatar} />
                  <span className="min-w-0 break-words">{m.id === user.id ? "You" : m.name}</span>
                </li>
              ))}
              {todo.invites.map((i) => (
                <li key={i.id} className="break-all">{i.email} <span className="note-muted">· {i.declined ? "declined" : "invited"}</span></li>
              ))}
            </ul>
          </section>

          {todo.history.length > 0 && (
            <details className="border-t border-foreground/15 pt-2 text-sm">
              <summary className="flex min-h-11 cursor-pointer items-center">Description history ({todo.history.length})</summary>
              <ol className="mt-2 flex flex-col gap-2 text-xs">
                {todo.history.map((h) => (
                  <li key={h.id} data-testid="history-entry" className="rounded-md bg-foreground/5 p-2 break-words">
                    <p className="note-muted">
                      {h.author_name}, <time dateTime={h.created_at} suppressHydrationWarning>{new Date(h.created_at).toLocaleString()}</time>
                    </p>
                    <p className="note-muted mt-1 whitespace-pre-wrap line-through">{h.previous ?? "(empty)"}</p>
                    <p className="mt-1 whitespace-pre-wrap">{h.next ?? "(empty)"}</p>
                  </li>
                ))}
              </ol>
            </details>
          )}

          <div className="border-t border-foreground/15 pt-4">
            {mode === "delete" || mode === "leave" ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm">{mode === "delete" ? "Delete permanently?" : "Leave this todo?"}</span>
                <button className={`${button} text-danger`} disabled={pending} onClick={() => run(() => (mode === "delete" ? deleteTodo : leaveTodo)(todo.id))}>Confirm</button>
                <button className={button} disabled={pending} onClick={close}>Cancel</button>
              </div>
            ) : (
              <button className={`${button} -ml-4 text-danger`} disabled={pending} onClick={() => setMode(owner ? "delete" : "leave")}>
                {owner ? "Delete todo" : "Leave todo"}
              </button>
            )}
          </div>
        </>
      )}

      {error && <p role="alert" className="text-sm text-danger">{error}</p>}

      {people && owner && (
        <Sheet title="People" onClose={closePeople}>
          <PeoplePanel todo={todo} suggestions={suggestions} user={user.email} onClose={closePeople} />
        </Sheet>
      )}
    </div>
  );
}
