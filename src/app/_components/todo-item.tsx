"use client";

import { useCallback, useState, useTransition } from "react";
import { deleteTodo, leaveTodo, setPinned, setStatus, updateDescription, updateTodo } from "../actions";
import { formatDueDate } from "@/lib/todos/order";
import { reopenTarget, sharingLabel, type Status, type Todo } from "@/lib/todos/view";
import type { Suggestion } from "@/lib/sharing/suggestions";
import { PeoplePanel } from "./people-panel";
import { TodoForm } from "./todo-form";

const button = "rounded-md px-2 py-1 text-sm hover:bg-foreground/10 disabled:opacity-50";
const labels: Record<Status, string> = { open: "Open", accepted: "Accepted", in_progress: "In progress", done: "Done" };

export function TodoItem({ todo, suggestions, user }: { todo: Todo; suggestions: Suggestion[]; user: { id: string; email: string } }) {
  const [mode, setMode] = useState<"view" | "edit" | "delete" | "people" | "leave">("view");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const close = useCallback(() => setMode("view"), []);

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
  const owner = todo.role === "owner";
  return (
    <li data-testid="todo" className="rounded-xl border border-foreground/15 p-3">
      {mode === "edit" ? (
        <>
          {!owner && <p className="mb-2 font-medium">{todo.title}</p>}
          <TodoForm
            action={(owner ? updateTodo : updateDescription).bind(null, todo.id)}
            initial={{ title: todo.title, description: todo.description ?? "", dueDate: todo.due_date ?? "" }}
            version={todo.descriptionVersion}
            descriptionOnly={!owner}
            submitLabel="Save"
            onSaved={close}
            onCancel={close}
          />
        </>
      ) : (
        <>
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1.5 size-4"
              aria-label={done ? `Reopen ${todo.title}` : `Mark ${todo.title} as done`}
              checked={done}
              disabled={pending}
              onChange={() => run(() => setStatus(todo.id, done ? reopenTarget(todo) : "done"))}
            />
            <div className="min-w-0 flex-1 break-words">
              <p className={done ? "line-through opacity-60" : "font-medium"}>{todo.title}</p>
              {todo.description && <p data-testid="description" className="whitespace-pre-wrap text-sm opacity-70">{todo.description}</p>}
              <p className="mt-1 text-xs opacity-60">
                {[todo.pinned && "Pinned", labels[todo.status], todo.due_date && `Due ${formatDueDate(todo.due_date)}`, sharingLabel(todo, user.id)]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {todo.history.length > 0 && (
                <details className="mt-2 text-xs">
                  <summary className="cursor-pointer opacity-60">Description history ({todo.history.length})</summary>
                  <ol className="mt-2 flex flex-col gap-2">
                    {todo.history.map((h) => (
                      <li key={h.id} data-testid="history-entry" className="rounded-md bg-foreground/5 p-2">
                        <p className="opacity-60">
                          {h.author_name}, <time dateTime={h.created_at} suppressHydrationWarning>{new Date(h.created_at).toLocaleString()}</time>
                        </p>
                        <p className="mt-1 whitespace-pre-wrap line-through opacity-60">{h.previous ?? "(empty)"}</p>
                        <p className="mt-1 whitespace-pre-wrap">{h.next ?? "(empty)"}</p>
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </div>
          </div>
          {mode === "people" ? (
            <PeoplePanel todo={todo} suggestions={suggestions} user={user.email} onClose={close} />
          ) : (
            <div className="mt-2 flex flex-wrap justify-end gap-1">
              {mode === "delete" || mode === "leave" ? (
                <>
                  <span className="self-center text-sm">
                    {mode === "delete" ? "Delete permanently?" : "Leave this todo?"}
                  </span>
                  <button className={`${button} text-red-600`} disabled={pending} onClick={() => run(() => (mode === "delete" ? deleteTodo : leaveTodo)(todo.id))}>
                    Confirm
                  </button>
                  <button className={button} disabled={pending} onClick={close}>Cancel</button>
                </>
              ) : (
                <>
                  {!owner && todo.status === "accepted" && (
                    <button className={button} disabled={pending} onClick={() => run(() => setStatus(todo.id, "in_progress"))}>Start</button>
                  )}
                  <button className={button} disabled={pending} onClick={() => run(() => setPinned(todo.id, !todo.pinned))}>
                    {todo.pinned ? "Unpin" : "Pin"}
                  </button>
                  <button className={button} disabled={pending} onClick={() => setMode("edit")}>
                    {owner ? "Edit" : "Edit description"}
                  </button>
                  {owner ? (
                    <>
                      <button className={button} disabled={pending} onClick={() => setMode("people")}>
                        {todo.members.length || todo.invites.length || todo.linkOn ? "People" : "Share"}
                      </button>
                      <button className={button} disabled={pending} onClick={() => setMode("delete")}>Delete</button>
                    </>
                  ) : (
                    <button className={button} disabled={pending} onClick={() => setMode("leave")}>Leave</button>
                  )}
                </>
              )}
            </div>
          )}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        </>
      )}
    </li>
  );
}
