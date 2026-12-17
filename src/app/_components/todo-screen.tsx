"use client";

import Link from "next/link";
import { useCardLook } from "./todo-shell";
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { CloseTo, CloseTodo, RESET_TODO, SETTLE_TODO } from "./close-todo";
import { PeopleList } from "./assign";
import { Attachments } from "./attachments";
import { Subtasks } from "./subtasks";
import { hasUnsaved } from "./unsaved";
import { deleteTodo, leaveTodo, setFrame, setLook, setSize, setPinned, setStatus, updateTodo } from "../actions";
import { SIZES, paperMarks, COLORS, PAPERS } from "@/lib/todos/notes";
import { hasEarlierText, sharingWarning, type ActivityRow } from "@/lib/todos/activity";
import { statusLabels, type Profiles, type Todo } from "@/lib/todos/view";
import type { Suggestion } from "@/lib/sharing/suggestions";
import { FramePicker } from "./frame";
import { Rich } from "./rich";
import { Timeline } from "./timeline";
import type { CommentRow } from "@/lib/todos/timeline";
import { Avatar } from "./avatar";
import { iconButton } from "./buttons";
import { Checkbox } from "./checkbox";
import { useCompletion } from "./completion";
import { DueDate } from "./due-date";
import { PeoplePanel } from "./people-panel";
import { useSheet } from "./sheet";
import { TodoForm } from "./todo-form";
import { Icon } from "./icon";

// Narrower than it is tall, so all ten choices and the delete button share a line on a phone.
const swatch = "flex size-11 rounded-full items-center justify-center motion-safe:transition hover:scale-110 active:scale-95 disabled:opacity-50";
// The real paper patterns are too fine to read at swatch size, so each gets a drawing of itself.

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
    // Just before the note goes: an update to one that is already away waits until it comes back, and would show the old text first.
    const settle = () => {
      // Only a draft is cleared early. An untouched form is put away on return, so nothing snaps back as it goes.
      if (discarded.current && hasUnsaved()) setRound((n) => n + 1);
    };
    // Effects run again when Next un-hides the route. Leaving by the browser's back button keeps a draft.
    if (shown.current && (discarded.current || !hasUnsaved())) setRound((n) => n + 1);
    discarded.current = false;
    shown.current = true;
    window.addEventListener(RESET_TODO, discard);
    window.addEventListener(SETTLE_TODO, settle);
    return () => {
      window.removeEventListener(RESET_TODO, discard);
      window.removeEventListener(SETTLE_TODO, settle);
    };
  }, []);
  return <OpenTodo key={round} {...props} />;
}

function OpenTodo({
  todo,
  parent,
  subtasks,
  below,
  activity,
  comments,
  avatars,
  suggestions,
  user,
}: {
  todo: Todo;
  /** The todo this is a part of, if the viewer can see it. */
  parent: { id: string; title: string } | null;
  subtasks: Todo[];
  /** How many todos are under this one, at every level. */
  below: number;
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
  const setDestination = useContext(CloseTo);
  // A pinned subtask opened from its own note closes back to the board.
  const search = useSearchParams();
  const fromBoard = search.get("from") === "board";
  // What a button in an email asked for. Nothing is changed until it is confirmed here.
  const step = search.get("do");
  const root = useRef<HTMLDivElement>(null);
  const clearStep = useCallback(() => window.history.replaceState(null, "", window.location.pathname), []);
  useEffect(() => {
    if (step !== "reply" && step !== "share") return;
    // After the note has finished opening, which moves the focus itself.
    const timer = setTimeout(() => {
      if (step === "reply") root.current?.querySelector<HTMLTextAreaElement>('textarea[aria-label="Write a comment"]')?.focus();
      else if (todo.manages) setPeople(true);
      clearStep();
    }, 350);
    return () => clearTimeout(timer);
  }, [step, todo.manages, setPeople, clearStep]);
  const destination = parent && !fromBoard ? `/t/${parent.id}` : "/";
  useLayoutEffect(() => {
    setDestination(destination);
    return () => setDestination("/");
  }, [destination, setDestination]);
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
  const { manages } = todo;
  const member = todo.members.some((m) => m.id === user.id);
  const assignedToMe = todo.assignees.some((p) => p.id === user.id);
  // A shared todo is "accepted" until someone starts it. Only a subtask is open with other people on it.
  const canStart = todo.status === "accepted" ? !owner || assignedToMe : todo.status === "open" && (!!parent || !owner);
  // The newest description edit; without one, the text is as the owner wrote it.
  const edit = activity.find((row) => row.kind === "description");
  const writer = edit?.actor_name
    ? { id: edit.actor_id, name: edit.actor_name, avatar: (edit.actor_id && avatars.get(edit.actor_id)?.avatar) || null }
    : todo.owner;
  const asking =
    step === "reopen" && done ? { question: "Reopen this?", yes: () => toggle(todo) }
    : step === "done" && !done ? { question: "Mark this as done?", yes: () => toggle(todo) }
    : step === "start" && canStart ? { question: "Start this?", yes: () => run(() => setStatus(todo.id, "in_progress")) }
    : null;
  useCardLook(todo.color, todo.paper, todo.frame);
  const writerLabel = `${edit ? "Last edited" : "Written"} by ${writer.id === user.id ? "you" : writer.name}`;
  return (
    <div ref={root} className="contents">
      {parent && destination !== "/" ? mode !== "edit" && (
        // On a subtask the way back is up, and says where to.
        <Link href={destination} scroll={false} onNavigate={(e) => { e.preventDefault(); closeTodo(); }} data-testid="parent" aria-label={`Back to ${parent.title}`} className="-mx-1 -mb-6 mt-2 flex min-h-10 max-w-full items-center gap-1.5 self-start rounded-full py-1 pr-3 pl-2 text-sm note-muted motion-safe:transition hover:bg-foreground/[0.08]">
          <svg aria-hidden viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4 4 9l5 5" /><path d="M4 9h10a6 6 0 0 1 6 6v5" /></svg>
          <span className="min-w-0 truncate"><Rich text={parent.title} /></span>
        </Link>
      ) : parent && (
        <Link href={`/t/${parent.id}`} scroll={false} onNavigate={(e) => { if (hasUnsaved()) { e.preventDefault(); closeTodo(); } }} data-testid="parent" className="-mb-7 flex min-h-9 max-w-full items-center gap-1.5 self-start pt-2 text-sm note-muted hover:underline">
          <span className="shrink-0">in</span>
          <span className="min-w-0 truncate"><Rich text={parent.title} /></span>
        </Link>
      )}
      <div className="-mx-2 flex items-start gap-1 pt-2">
        {destination === "/" && mode !== "edit" && (
          <Link href="/" scroll={false} onNavigate={(e) => { e.preventDefault(); closeTodo(); }} className={iconButton} aria-label="Back to your todos" data-tooltip="Back">
            <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg>
          </Link>
        )}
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
        <h2 hidden={mode === "edit"} className={`min-w-0 flex-1 py-1 font-hand text-2xl leading-9 break-words ${struck && mode !== "edit" ? "line-through decoration-2" : ""}`}><Rich text={todo.title} /></h2>
        {mode === "edit" && <span className="flex-1" />}
        {mode !== "edit" && (
          <button type="button" className={iconButton} disabled={pending} aria-label="Edit" data-tooltip="Edit" onClick={() => setMode("edit")}>
            <Icon e="✏️" />
          </button>
        )}
        {canStart && (
          <button type="button" className={iconButton} disabled={pending} aria-label="Start" data-tooltip="Start" onClick={() => run(() => setStatus(todo.id, "in_progress"))}>
            <Icon e="✍️" />
          </button>
        )}
        <button type="button" className={`${iconButton} ${todo.pinned ? "before:bg-foreground/10" : ""}`} disabled={pending} aria-label={todo.pinned ? "Unpin" : "Pin"} data-tooltip={todo.pinned ? "Unpin" : "Pin"} onClick={() => run(() => setPinned(todo.id, !todo.pinned))}>
          <Icon e="📌" className={`text-xl motion-safe:transition ${todo.pinned ? "-rotate-45 drop-shadow" : "opacity-40 grayscale"}`} />
        </button>
      </div>

      {asking && mode === "view" && (
        <div data-testid="email-step" className="note-drop -mt-2 flex items-center justify-between gap-2 rounded-xl border border-dashed border-foreground/30 bg-foreground/[0.03] py-1 pr-1 pl-4">
          <span>{asking.question}</span>
          <span className="flex">
            <button type="button" className={iconButton} disabled={pending} aria-label="Yes" data-tooltip="Yes" onClick={() => { clearStep(); asking.yes(); }}>
              <Icon e="✅" />
            </button>
            <button type="button" className={iconButton} disabled={pending} aria-label="Not now" data-tooltip="Not now" onClick={clearStep}>
              <Icon e="✖️" />
            </button>
          </span>
        </div>
      )}

      {mode === "edit" ? (
        <div className="-mt-3">
          <TodoForm
            action={updateTodo.bind(null, todo.id)}
            initial={{ title: todo.title, description: todo.description ?? "", dueDate: todo.due_date ?? "", color: todo.color, paper: todo.paper }}
            version={todo.descriptionVersion}
            pickers={false}
            submitLabel="Save"
            onSaved={close}
            onCancel={close}
          />
        </div>
      ) : (
          todo.description && (
          <div className="-mt-3 flex items-start gap-3">
            <span data-testid="description-author" className="mt-2.5 flex shrink-0" data-tooltip={writerLabel}>
              <Avatar name={writer.name} url={writer.avatar} />
              <span className="sr-only">{writerLabel}</span>
            </span>
            <p data-testid="description" className="min-w-0 flex-1 pt-2 text-xl leading-8 break-words whitespace-pre-wrap"><Rich text={todo.description} /></p>
          </div>
          )
      )}
          <div className="-mt-4 flex items-center justify-between gap-3">
            <p className="note-muted text-sm">{mode !== "edit" && todo.due_date && <DueDate date={todo.due_date} status={todo.status} />}</p>
            <div className="flex min-w-0 items-center gap-1">
            {todo.assignees.length > 0 && (
              <span data-testid="assigned-summary" className="flex items-center">
                {assignedToMe && <span aria-hidden data-testid="assigned-to-you" className="rounded-full border border-current/40 px-1.5 text-[11px] leading-4 whitespace-nowrap">for you</span>}
                <span className="sr-only">For {todo.assignees.map((p) => (p.id === user.id ? "you" : p.name)).join(", ")}</span>
              </span>
            )}
            <ul data-testid="people-section" aria-label="People" className="flex min-w-0 flex-wrap justify-end pl-4">
              {todo.people.map((person, i) => {
                const name = person.id === user.id ? "You" : person.name;
                const label = i === 0 ? `${name} (owner)` : name;
                return (
                  <li key={person.id} data-testid={i === 0 ? "owner" : "person"} className="-ml-4">
                    <button type="button" className="relative flex h-11 w-9 items-center justify-center motion-safe:transition hover:z-10 hover:-translate-y-1 focus-visible:z-10 focus-visible:-translate-y-1" aria-label={label} aria-expanded={people} data-tooltip={label} onClick={() => setPeople(!people)}>
                      <span className="flex rounded-full ring-2 ring-[var(--note)]"><Avatar name={person.name} url={person.avatar} /></span>
                      {todo.assignees.some((a) => a.id === person.id) && <Icon e="🎯" className="!absolute right-0 bottom-0.5 text-xs leading-none" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            {manages && (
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
              {manages ? (
                <PeoplePanel todo={todo} userId={user.id} warning={sharingWarning(hasEarlierText(activity))} suggestions={suggestions} user={user.email} onClose={closePeople} />
              ) : (
                <PeopleList todo={todo} userId={user.id} lookup={{ suggestions, user: user.email }} />
              )}
            </section>
          )}

          <Attachments todo={todo} userId={user.id} />

          <Subtasks subtasks={subtasks} parent={{ id: todo.id, title: todo.title }} userId={user.id} lookup={{ suggestions, user: user.email }} />

          <Timeline todoId={todo.id} activity={activity} comments={comments} userId={user.id} owner={manages} avatars={avatars}>
            {/* The activity says how the todo got here; this is for screen readers. */}
            <p data-testid="status" className="sr-only">{statusLabels[todo.status]}</p>
          </Timeline>

          <div className="flex items-center gap-1">
            {mode === "view" && (
              <>
                <button type="button" popoverTarget={`style-${todo.id}`} className={`${iconButton} ml-auto`} aria-label="Style" data-tooltip="Style">
                  <Icon e="🎨" />
                </button>
                <div id={`style-${todo.id}`} popover="auto" data-testid="style" className="style-menu note paper p-2">
                  {owner && !parent && (
                    <>
                      <div role="group" aria-label="Color" className="flex">
                        {COLORS.map((c) => (
                          <button key={c} type="button" className={swatch} disabled={pending} aria-label={c} aria-pressed={c === todo.color} data-tooltip={c} onClick={() => run(() => setLook(todo.id, { color: c }))}>
                            <span aria-hidden data-color={c} className={`m-auto block size-7 rounded-[50%_45%_55%_48%] border border-foreground/30 bg-[var(--note)] ${c === todo.color ? "ring-2 ring-foreground" : ""}`} />
                          </button>
                        ))}
                      </div>
                      <div role="group" aria-label="Paper" className="flex">
                        {PAPERS.map((p) => (
                          <button key={p} type="button" className={swatch} disabled={pending} aria-label={p} aria-pressed={p === todo.paper} data-tooltip={p} onClick={() => run(() => setLook(todo.id, { paper: p }))}>
                            <svg aria-hidden viewBox="0 0 22 22" className={`m-auto size-7 rounded-[4px] border border-foreground/30 ${p === todo.paper ? "ring-2 ring-foreground" : ""}`} fill="none" stroke="currentColor" strokeWidth={p === "dotted" ? 2 : 1} strokeLinecap="round">
                              <path d={paperMarks[p]} />
                            </svg>
                          </button>
                        ))}
                      </div>
                      <div className="my-1 border-t border-dashed border-current/20" />
                    </>
                  )}
                  <div role="group" aria-label="Size" className="flex">
                    {([SIZES[0], null, SIZES[1]] as const).map((z) => (
                      <button key={z ?? "normal"} type="button" className={swatch} disabled={pending} aria-label={z ?? "normal"} aria-pressed={z === todo.size} data-tooltip={z ?? "normal"} onClick={() => run(() => setSize(todo.id, z))}>
                        <span aria-hidden className={`m-auto flex size-7 items-center justify-center rounded-[4px] ${z === todo.size ? "ring-2 ring-foreground" : ""}`}>
                          <span data-color={todo.color} className={`block bg-[var(--note)] shadow-[0_0_0_1px_rgb(0_0_0/0.25)] ${z === "small" ? "h-2.5 w-3.5" : z === "large" ? "h-[18px] w-6" : "h-3.5 w-[18px]"}`} />
                        </span>
                      </button>
                    ))}
                  </div>
                  <FramePicker value={todo.frame} color={todo.color} disabled={pending} onPick={(f) => run(() => setFrame(todo.id, f))} />
                </div>
              </>
            )}
            <div className={mode === "view" ? "" : "ml-auto"}>
            {mode === "delete" || mode === "leave" ? (
              <div className="flex flex-wrap items-center justify-end gap-3">
                <span className="text-sm">{mode === "leave" ? "Leave this todo?" : below ? `Delete this and its ${below === 1 ? "subtask" : `${below} subtasks`} permanently?` : "Delete permanently?"}</span>
                <button type="button" className={iconButton} disabled={pending} aria-label="Confirm" data-tooltip={mode === "delete" ? "Yes, delete" : "Yes, leave"} onClick={() => run(() => (mode === "delete" ? deleteTodo : leaveTodo)(todo.id))}>
                  <Icon e="✅" />
                </button>
                <button type="button" className={iconButton} disabled={pending} aria-label="Cancel" data-tooltip="Cancel" onClick={close}>
                  <Icon e="✖️" />
                </button>
              </div>
            ) : manages || member ? (
              <button type="button" className={iconButton} disabled={pending} aria-label={manages ? "Delete todo" : "Leave todo"} data-tooltip={manages ? "Delete todo" : "Leave todo"} onClick={() => setMode(manages ? "delete" : "leave")}>
                <Icon e={manages ? "🗑️" : "👋"} />
              </button>
            ) : null}
            </div>
          </div>

      {error && <p role="alert" className="text-sm text-danger">{error}</p>}


    </div>
  );
}
