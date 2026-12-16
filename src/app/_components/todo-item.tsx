"use client";

import { useCallback, useState, useTransition } from "react";
import { deleteTodo, setDone, setPinned, updateTodo } from "../actions";
import { formatDueDate } from "@/lib/todos/order";
import { TodoForm } from "./todo-form";

export type Todo = {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  status: "open" | "done";
  created_at: string;
  pinned: boolean;
};

const button = "rounded-md px-2 py-1 text-sm hover:bg-foreground/10 disabled:opacity-50";

export function TodoItem({ todo }: { todo: Todo }) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const close = useCallback(() => setMode("view"), []);

  function run(action: () => Promise<void>) {
    setError(undefined);
    startTransition(async () => {
      try {
        await action();
      } catch (e) {
        if (e && typeof e === "object" && "digest" in e && String(e.digest).startsWith("NEXT_REDIRECT")) throw e;
        setError("Something went wrong. Please try again.");
      }
    });
  }

  const done = todo.status === "done";
  return (
    <li data-testid="todo" className="rounded-xl border border-foreground/15 p-3">
      {mode === "edit" ? (
        <TodoForm
          action={updateTodo.bind(null, todo.id)}
          initial={{ title: todo.title, description: todo.description ?? "", dueDate: todo.due_date ?? "" }}
          submitLabel="Save"
          onSaved={close}
          onCancel={close}
        />
      ) : (
        <>
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1.5 size-4"
              aria-label={done ? `Reopen ${todo.title}` : `Mark ${todo.title} as done`}
              checked={done}
              disabled={pending}
              onChange={() => run(() => setDone(todo.id, !done))}
            />
            <div className="min-w-0 flex-1 break-words">
              <p className={done ? "line-through opacity-60" : "font-medium"}>{todo.title}</p>
              {todo.description && <p className="whitespace-pre-wrap text-sm opacity-70">{todo.description}</p>}
              <p className="mt-1 text-xs opacity-60">
                {[todo.pinned && "Pinned", done ? "Done" : "Open", todo.due_date && `Due ${formatDueDate(todo.due_date)}`]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </div>
          <div className="mt-2 flex justify-end gap-1">
            {mode === "delete" ? (
              <>
                <span className="self-center text-sm">Delete permanently?</span>
                <button className={`${button} text-red-600`} disabled={pending} onClick={() => run(() => deleteTodo(todo.id))}>
                  Confirm
                </button>
                <button className={button} disabled={pending} onClick={close}>
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button className={button} disabled={pending} onClick={() => run(() => setPinned(todo.id, !todo.pinned))}>
                  {todo.pinned ? "Unpin" : "Pin"}
                </button>
                <button className={button} disabled={pending} onClick={() => setMode("edit")}>
                  Edit
                </button>
                <button className={button} disabled={pending} onClick={() => setMode("delete")}>
                  Delete
                </button>
              </>
            )}
          </div>
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
        </>
      )}
    </li>
  );
}
