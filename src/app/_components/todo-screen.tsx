"use client";

import Link from "next/link";
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { CloseTodo, RESET_TODO } from "./close-todo";
import { hasUnsaved } from "./unsaved";
import { deleteTodo, leaveTodo, setLook, setPinned, setStatus, updateDescription, updateTodo } from "../actions";
import { COLORS, PAPERS } from "@/lib/todos/notes";
import { hasEarlierText, sharingWarning, type ActivityRow } from "@/lib/todos/activity";
import { statusLabels, type Profiles, type Todo } from "@/lib/todos/view";
import type { Suggestion } from "@/lib/sharing/suggestions";
import { Rich } from "./rich";
import { Timeline } from "./timeline";
import type { CommentRow } from "@/lib/todos/timeline";
import { Avatar } from "./avatar";
import { iconButton, secondary } from "./buttons";
import { Checkbox } from "./checkbox";
import { useCompletion } from "./completion";
import { DueDate } from "./due-date";
import { PeoplePanel } from "./people-panel";
import { useSheet } from "./sheet";
import { TodoForm } from "./todo-form";

// Narrower than it is tall, so all ten choices and the delete button share a line on a phone.
const swatch = "flex h-11 w-7 items-center justify-center motion-safe:transition hover:scale-110 active:scale-95 disabled:opacity-50";
// The real paper patterns are too fine to read at swatch size, so each gets a drawing of itself.
const paperMarks = {
  plain: "",
  lined: "M4 6.5h12M4 10h12M4 13.5h12",
  grid: "M7 3v14M13 3v14M3 7h14M3 13h14",
  dotted: "M5.5 5.5h.01M10 5.5h.01M14.5 5.5h.01M5.5 10h.01M10 10h.01M14.5 10h.01M5.5 14.5h.01M10 14.5h.01M14.5 14.5h.01",
};

/**
 * Remounted to put its forms away when it is opened again after being closed. Not while it is
 * closing: it stays on screen until the board has loaded, and would be seen snapping back.
 */
export function TodoScreen(props: React.ComponentProps<typeof OpenTodo>) {
  const [round, setRound] = useState(0);
  const shown = useRef(false);
  const discarded = useRef(false);
  useLayoutEffect(() => {
    const discard = () => {
      discarded.current = true;
    };
    // Effects run again when Next un-hides the route. Leaving by the browser's back button keeps a draft.
    if (shown.current && (discarded.current || !hasUnsaved())) setRound((n) => n + 1);
    discarded.current = false;
    shown.current = true;
    window.addEventListener(RESET_TODO, discard);
    return () => window.removeEventListener(RESET_TODO, discard);
  }, []);
  return <OpenTodo key={round} {...props} />;
}

function OpenTodo({
  todo,
  activity,
  comments,
  avatars,
  suggestions,
  user,
}: {
  todo: Todo;
  activity: ActivityRow[];
  comments: CommentRow[];
  avatars: Profiles;
  suggestions: Suggestion[];
  user: { id: string; email: string };
}) {
  const [mode, setMode] = useState<"view" | "edit" | "delete" | "leave">("view");
  const [people, setPeople] = useSheet();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const { crossing, toggle } = useCompletion();
  const closeTodo = useContext(CloseTodo);
  const close = useCallback(() => setMode("view"), []);
  const closePeople = useCallback(() => setPeople(false), [setPeople]);
  useEffect(() => {
    if (!people) return;
    // Escape closes the people details first, and only then the note. Capturing, to get there before the frame does.
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (e.target instanceof Element && e.target.closest("input:not([type=checkbox]), textarea")) return;
      e.preventDefault();
      closePeople();
    }
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [people, closePeople]);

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
  // The newest description edit; without one, the text is as the owner wrote it.
  const edit = activity.find((row) => row.kind === "description");
  const writer = edit?.actor_name
    ? { id: edit.actor_id, name: edit.actor_name, avatar: (edit.actor_id && avatars.get(edit.actor_id)?.avatar) || null }
    : todo.owner;
  const writerLabel = `${edit ? "Last edited" : "Written"} by ${writer.id === user.id ? "you" : writer.name}`;
  return (
    <div
      data-testid="todo-screen"
      data-color={todo.color}
      data-paper={todo.paper}
      className="note note-lift flex min-h-dvh w-full flex-col gap-6 !rounded-none px-4 pb-10 lg:min-h-0 lg:max-w-lg lg:!rounded-[3px] lg:px-6"
    >
      <div className="-mx-2 flex items-start gap-1 pt-2">
        <Link href="/" scroll={false} onNavigate={(e) => { e.preventDefault(); closeTodo(); }} className={iconButton} aria-label="Back to your todos" data-tooltip="Back">
          <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg>
        </Link>
        {mode !== "edit" && (
          <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
            <Checkbox
              size={30}
              aria-label={done ? `Reopen ${todo.title}` : `Mark ${todo.title} as done`}
              checked={struck}
              disabled={pending || crossing.has(todo.id)}
              onChange={() => toggle(todo)}
            />
          </label>
        )}
        <h2 hidden={mode === "edit" && owner} className={`min-w-0 flex-1 py-1 font-hand text-2xl leading-9 break-words ${struck && mode !== "edit" ? "line-through decoration-2" : ""}`}><Rich text={todo.title} /></h2>
        {mode === "edit" && owner && <span className="flex-1" />}
        <button type="button" className={iconButton} disabled={pending} aria-label={todo.pinned ? "Unpin" : "Pin"} data-tooltip={todo.pinned ? "Unpin" : "Pin"} onClick={() => run(() => setPinned(todo.id, !todo.pinned))}>
          <span aria-hidden className={`text-xl ${todo.pinned ? "drop-shadow" : "opacity-40 grayscale"}`}>📌</span>
        </button>
      </div>

      {mode === "edit" ? (
        <div className="-mt-3">
          <TodoForm
            action={(owner ? updateTodo : updateDescription).bind(null, todo.id)}
            initial={{ title: todo.title, description: todo.description ?? "", dueDate: todo.due_date ?? "", color: todo.color, paper: todo.paper }}
            version={todo.descriptionVersion}
            descriptionOnly={!owner}
            pickers={false}
            submitLabel="Save"
            onSaved={close}
            onCancel={close}
          />
        </div>
      ) : (
          <div className="-mt-3 flex items-start gap-3">
            {todo.description && (
              <span data-testid="description-author" className="mt-2.5 flex shrink-0" data-tooltip={writerLabel}>
                <Avatar name={writer.name} url={writer.avatar} />
                <span className="sr-only">{writerLabel}</span>
              </span>
            )}
            <div className="min-w-0 flex-1 pt-2">
              {todo.description ? (
                <p data-testid="description" className="text-xl leading-8 break-words whitespace-pre-wrap"><Rich text={todo.description} /></p>
              ) : (
                <p className="note-muted text-lg">No description</p>
              )}
            </div>
            <button type="button" className={iconButton} disabled={pending} aria-label={owner ? "Edit" : "Edit description"} data-tooltip={owner ? "Edit" : "Edit description"} onClick={() => setMode("edit")}>
              <span aria-hidden>✏️</span>
            </button>
          </div>
      )}
          <div className="-mt-4 flex items-center justify-between gap-3">
            <p className="note-muted text-sm">{mode !== "edit" && todo.due_date && <DueDate date={todo.due_date} status={todo.status} />}</p>
            <div className="flex min-w-0 items-center gap-1">
            <ul data-testid="people-section" aria-label="People" className="flex min-w-0 flex-wrap justify-end pl-4">
              {[todo.owner, ...todo.members].map((person, i) => {
                const name = person.id === user.id ? "You" : person.name;
                const label = i === 0 ? `${name} (owner)` : name;
                return (
                  <li key={person.id} data-testid={i === 0 ? "owner" : "person"} className="-ml-4">
                    <button type="button" className="relative flex h-11 w-9 items-center justify-center motion-safe:transition hover:z-10 hover:-translate-y-1 focus-visible:z-10 focus-visible:-translate-y-1" aria-label={label} aria-expanded={people} data-tooltip={label} onClick={() => setPeople(!people)}>
                      <span className="flex rounded-full ring-2 ring-[var(--note)]"><Avatar name={person.name} url={person.avatar} /></span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {owner && (
              <button type="button" className={iconButton} aria-label="Share" aria-expanded={people} data-tooltip="Share" onClick={() => setPeople(!people)}>
                <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="10" cy="8" r="3.6" />
                  <path d="M3.5 20c.4-3.6 3-5.6 6.5-5.6s6.1 2 6.500 5.600M19 7.500v6M16 10.500h6" />
                </svg>
              </button>
            )}
            </div>
          </div>

          {people && (
            <section aria-label="People" className="note-drop rounded-xl border border-dashed border-foreground/30 bg-foreground/[0.03] p-3">
              {owner ? (
                <PeoplePanel todo={todo} warning={sharingWarning(hasEarlierText(activity), comments.some((c) => !c.deleted_at))} suggestions={suggestions} user={user.email} onClose={closePeople} />
              ) : (
                <ul data-testid="people-details" className="flex flex-col gap-3 text-sm">
                  {[todo.owner, ...todo.members].map((person, i) => (
                    <li key={person.id} className="flex items-center gap-2">
                      <Avatar name={person.name} url={person.avatar} />
                      <span className="min-w-0 break-words">
                        {person.id === user.id ? "You" : person.name}
                        {i === 0 && <span className="note-muted"> · owner</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <Timeline todoId={todo.id} activity={activity} comments={comments} userId={user.id} owner={owner} avatars={avatars}>
            {/* The activity says how the todo got here; this is for screen readers. */}
            <p data-testid="status" className="sr-only">{statusLabels[todo.status]}</p>
            {!owner && todo.status === "accepted" && (
              <button type="button" className={`${secondary} mb-3`} disabled={pending} onClick={() => run(() => setStatus(todo.id, "in_progress"))}>
                <span aria-hidden className="text-xl">✍️</span> Start
              </button>
            )}
          </Timeline>

          <div className="flex items-center justify-between gap-1">
            {owner && mode === "view" && (
              <div className="flex min-w-0 items-center">
                <div role="group" aria-label="Color" className="flex">
                  {COLORS.map((c) => (
                    <button key={c} type="button" className={swatch} disabled={pending} aria-label={c} aria-pressed={c === todo.color} data-tooltip={c} onClick={() => run(() => setLook(todo.id, { color: c }))}>
                      <span aria-hidden data-color={c} className={`block size-[22px] rounded-full border border-foreground/30 bg-[var(--note)] ${c === todo.color ? "ring-2 ring-foreground" : ""}`} />
                    </button>
                  ))}
                </div>
                <span aria-hidden className="mx-1 h-6 w-px bg-foreground/20" />
                <div role="group" aria-label="Paper" className="flex">
                  {PAPERS.map((p) => (
                    <button key={p} type="button" className={swatch} disabled={pending} aria-label={p} aria-pressed={p === todo.paper} data-tooltip={p} onClick={() => run(() => setLook(todo.id, { paper: p }))}>
                      <svg aria-hidden viewBox="0 0 22 22" className={`size-[22px] rounded-[3px] border border-foreground/30 ${p === todo.paper ? "ring-2 ring-foreground" : ""}`} fill="none" stroke="currentColor" strokeWidth={p === "dotted" ? 2.25 : 1.25} strokeLinecap="round">
                        <path d={paperMarks[p]} />
                      </svg>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="ml-auto">
            {mode === "delete" || mode === "leave" ? (
              <div className="flex flex-wrap items-center justify-end gap-3">
                <span className="text-sm">{mode === "delete" ? "Delete permanently?" : "Leave this todo?"}</span>
                <button type="button" className={iconButton} disabled={pending} aria-label="Confirm" data-tooltip={mode === "delete" ? "Yes, delete" : "Yes, leave"} onClick={() => run(() => (mode === "delete" ? deleteTodo : leaveTodo)(todo.id))}>
                  <span aria-hidden>✅</span>
                </button>
                <button type="button" className={iconButton} disabled={pending} aria-label="Cancel" data-tooltip="Cancel" onClick={close}>
                  <span aria-hidden>✖️</span>
                </button>
              </div>
            ) : (
              <button type="button" className={iconButton} disabled={pending} aria-label={owner ? "Delete todo" : "Leave todo"} data-tooltip={owner ? "Delete todo" : "Leave todo"} onClick={() => setMode(owner ? "delete" : "leave")}>
                <span aria-hidden>{owner ? "🗑️" : "👋"}</span>
              </button>
            )}
            </div>
          </div>

      {error && <p role="alert" className="text-sm text-danger">{error}</p>}


    </div>
  );
}
