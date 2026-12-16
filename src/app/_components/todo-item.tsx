"use client";

import { useCallback, useState, useTransition } from "react";
import { deleteTodo, revokeShare, setPinned, setStatus, updateDescription, updateTodo } from "../actions";
import { formatDueDate } from "@/lib/todos/order";
import { reopenTarget, type Status, type Todo } from "@/lib/todos/view";
import type { Suggestion } from "@/lib/sharing/suggestions";
import { SharePanel } from "./share-panel";
import { TodoForm } from "./todo-form";

const button = "rounded-md px-2 py-1 text-sm hover:bg-foreground/10 disabled:opacity-50";
const labels: Record<Status, string> = { open: "Open", accepted: "Accepted", in_progress: "In progress", done: "Done" };

function sharingLabel(todo: Todo) {
  if (todo.role === "recipient") return `From ${todo.otherName}`;
  if (todo.share === "accepted") return `Shared with ${todo.otherName}`;
  if (todo.share === "pending") return "Waiting for someone to accept";
  if (todo.share === "declined") return "Invite declined";
  return null;
}

export function TodoItem({ todo, suggestions, user }: { todo: Todo; suggestions: Suggestion[]; user: string }) {
  const [mode, setMode] = useState<"view" | "edit" | "delete" | "share" | "revoke">("view");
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
                {[todo.pinned && "Pinned", labels[todo.status], todo.due_date && `Due ${formatDueDate(todo.due_date)}`, sharingLabel(todo)]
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
          {mode === "share" ? (
            <SharePanel todoId={todo.id} hasHistory={todo.history.length > 0} suggestions={suggestions} user={user} onClose={close} />
          ) : (
            <div className="mt-2 flex flex-wrap justify-end gap-1">
              {mode === "delete" || mode === "revoke" ? (
                <>
                  <span className="self-center text-sm">
                    {mode === "delete" ? "Delete permanently?" : todo.share === "accepted" ? `Stop sharing with ${todo.otherName}?` : "Cancel this link?"}
                  </span>
                  <button className={`${button} text-red-600`} disabled={pending} onClick={() => run(() => (mode === "delete" ? deleteTodo : revokeShare)(todo.id))}>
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
                  {owner && (
                    <>
                      {todo.share === "none" ? (
                        <button className={button} disabled={pending} onClick={() => setMode("share")}>Share</button>
                      ) : (
                        <button className={button} disabled={pending} onClick={() => setMode("revoke")}>Revoke</button>
                      )}
                      <button className={button} disabled={pending} onClick={() => setMode("delete")}>Delete</button>
                    </>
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
