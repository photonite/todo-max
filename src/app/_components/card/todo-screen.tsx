"use client";

import * as PaperArt from "@/app/_components/art/paper";
import Link from "next/link";
import { useCardLook } from "./todo-shell";
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CloseTo, CloseTodo, HomeTo, RESET_TODO, SETTLE_TODO } from "./close-todo";
import { boardHref, todoHref, type Board } from "../../../lib/todos/boards";
import { PeopleList } from "./assign";
import { Attachments } from "./attachments";
import { Subtasks } from "./subtasks";
import { hasUnsaved } from "@/app/_components/saving/unsaved";
import { hasDue, hasStatus } from "../../../lib/todos/kinds";
import { hasEarlierText, sharingWarning, type ActivityRow } from "../../../lib/todos/activity";
import { useLocale, useTranslations } from "next-intl";

import { directionOf } from "../../../i18n/locales";
import { textDirection } from "../../../lib/text-direction";
import type { Profiles, Todo } from "../../../lib/todos/view";
import type { Suggestion } from "../../../lib/sharing/suggestions";
import { UserPlusGlyph } from "@/app/_components/ui/glyphs";
import { Rich } from "@/app/_components/ui/rich";
import { Timeline } from "./timeline";
import type { CommentRow } from "../../../lib/todos/timeline";
import { Avatar } from "@/app/_components/ui/avatar";
import { iconButton } from "@/app/_components/ui/buttons";
import { Checkbox } from "@/app/_components/ui/checkbox";
import { useCompletion } from "./completion";
import { PeoplePanel } from "@/app/_components/sharing/people-panel";
import { useSheet } from "@/app/_components/ui/sheet";
import { InlineText } from "./inline-field";
import { freshSeeds } from "@/app/_components/ui/seed";
import { DateField } from "./date-field";
import { usePendingNotes } from "./pending-notes";
import { Fit } from "@/app/_components/board/fit-title";
import { Icon } from "@/app/_components/ui/icon";
import { ExportButton } from "@/app/_components/transfer/export-panel";
import { useOperationOwner } from "@/app/_components/saving/operation-provider";
import { useOptimisticCard } from "./use-optimistic-card";
import { useNoteLook } from "./use-note-look";
import { useFieldEditing } from "./use-field-editing";
import { useCardActions } from "./use-card-actions";
import { BoardMenu, CardDeparture, StyleMenu } from "./card-tools";
import { toolDivider } from "@/app/_components/ui/class-names";

// Narrower than it is tall, so all ten choices and the delete button share a line on a phone.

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
  todo: baseTodo,
  parent,
  subtasks,
  below,
  activity,
  activityInvitees,
  comments,
  avatars,
  suggestions,
  user,
  boards,
  boardId,
  placeIds,
  sharedIds,
  viewingBoard,
  deletableIds,
}: {
  /** The viewer's boards, the one to go back to, and every place this todo is on for them ("focus" or a board id). */
  boards: Board[];
  boardId: string | null;
  placeIds: string[];
  sharedIds: string[];
  viewingBoard: string | null;
  deletableIds: string[];
  todo: Todo;
  /** The todo this is a part of, if the viewer can see it. */
  parent: { id: string; title: string } | null;
  subtasks: Todo[];
  /** How many todos are under this one, at every level. */
  below: number;
  activity: ActivityRow[];
  activityInvitees: import("../../../lib/todos/activity").ActivityInvitee[];
  comments: CommentRow[];
  avatars: Profiles;
  suggestions: Suggestion[];
  user: { id: string; email: string };
}) {
  const t = useTranslations("todo");
  const dir = directionOf(useLocale());
  const [error, setError] = useState<string>();
  const mounted = useRef(true);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const [mode, setMode] = useState<"view" | "delete" | "leave" | "kind">("view");
  const pendingNotes = usePendingNotes();
  const dirty = pendingNotes.dirtyOf(baseTodo.id, viewingBoard);
  const card = useOptimisticCard({ baseTodo, placeIds, sharedIds, dirty });
  const { todo, shownPlaceIds, shownSharedIds, optimistic, setOptimistic } = card;
  const { shown, styleSaving, chooseLook } = useNoteLook({ todo, viewingBoard, pendingNotes, setError });
  const { fieldError, descriptionSaving, editingDescription, typingIn, commitField } = useFieldEditing({ todo, baseTodo, dirty, pendingNotes, card });
  const { departing, togglePin, startTodo, changeKind, placeOn, changeBoardCard, departTodo } = useCardActions({ todo, viewingBoard, boardId, pendingNotes, card, setError, setMode, mounted });
  const statusT = useTranslations("status");
  const activityT = useTranslations("activity");
  const operationOwner = useOperationOwner();
  // A card opened as it was written has its own screen now: forget the seed, and the mark that asked the page to wait for the save.
  useEffect(() => {
    freshSeeds.delete(baseTodo.id);
    document.cookie = "fresh-card=; path=/; max-age=0";
  }, [baseTodo.id]);
  const formT = useTranslations("form");
  const [people, setPeople] = useSheet();
  const { crossing, reopening, toggle } = useCompletion();
  const closeTodo = useContext(CloseTodo);
  const setDestination = useContext(CloseTo);
  const setHome = useContext(HomeTo);
  // A pinned subtask opened from its own note closes back to the board.
  const search = useSearchParams();
  const fromBoard = search.get("from") === "board";
  // What a button in an email asked for. Nothing is changed until it is confirmed here.
  const step = search.get("do");
  const root = useRef<HTMLDivElement>(null);
  const clearStep = useCallback(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("do");
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }, []);
  useEffect(() => {
    if (step !== "reply" && step !== "share") return;
    // After the note has finished opening, which moves the focus itself.
    const timer = setTimeout(() => {
      if (step === "reply") root.current?.querySelector<HTMLTextAreaElement>('textarea[data-composer]')?.focus();
      else if (todo.manages) setPeople(true);
      clearStep();
    }, 350);
    return () => clearTimeout(timer);
  }, [step, todo.manages, setPeople, clearStep]);
  const destination = parent && !fromBoard ? todoHref(parent.id, viewingBoard) : "/";
  useLayoutEffect(() => {
    setDestination(destination);
    return () => setDestination("/");
  }, [destination, setDestination]);
  // Closing the todo goes back to the board it is on.
  useLayoutEffect(() => {
    setHome(boardHref(viewingBoard ?? boardId));
    return () => setHome("/");
  }, [boardId, viewingBoard, setHome]);
  const close = useCallback(() => setMode("view"), [setMode]);
  const personalBoards = boards.filter((b) => !b.isShared);
  const sharedBoards = boards.filter((b) => b.isShared && b.id);
  const movable = !parent;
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


  const done = todo.status === "done";
  const struck = (done && !reopening.has(todo.id)) || crossing.has(todo.id);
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
    step === "reopen" && done ? { question: t("askReopen"), kind: "toggle" as const }
    : step === "done" && !done ? { question: t("askDone"), kind: "toggle" as const }
    : step === "start" && canStart ? { question: t("askStart"), kind: "start" as const }
    : null;
  useCardLook(shown.color, shown.paper, shown.frame);
  const writerName = writer.id === user.id ? t("you") : writer.name;
  const writerLabel = edit ? t("lastEdited", { name: writerName }) : t("writtenBy", { name: writerName });
  return (
    <div ref={root} className="contents">
      {parent && destination !== "/" ? (
        // On a subtask the way back is up, and says where to.
        <Link href={destination} scroll={false} onNavigate={(e) => { e.preventDefault(); closeTodo(); }} data-testid="parent" aria-label={t("backTo", { title: parent.title })} className="-mx-1 -mb-6 mt-2 flex min-h-10 max-w-full items-center gap-1.5 self-start rounded-full py-1 pe-3 ps-2 text-sm note-muted motion-safe:transition hover:bg-foreground/[0.08]">
          <PaperArt.UpTo className="size-5 shrink-0 rtl:-scale-x-100" />
          <span dir="auto" className="min-w-0 truncate"><Rich text={parent.title} /></span>
        </Link>
      ) : parent && (
        <Link href={todoHref(parent.id, viewingBoard)} scroll={false} onNavigate={(e) => { if (hasUnsaved() || operationOwner.getSnapshot().some((operation) => operation.scope === `todo:${todo.id}` && (operation.status === "pending" || operation.status === "unknown"))) { e.preventDefault(); closeTodo(); } }} data-testid="parent" className="-mb-7 flex min-h-9 max-w-full items-center gap-1.5 self-start pt-2 text-sm note-muted hover:underline">
          <span className="shrink-0">{t("in")}</span>
          <span dir="auto" className="min-w-0 truncate"><Rich text={parent.title} /></span>
        </Link>
      )}
      <div className="-mx-2 flex items-start gap-1 pt-2">
        {destination === "/" && (
          <Link href="/" scroll={false} onNavigate={(e) => { e.preventDefault(); closeTodo(); }} className={iconButton} aria-label={t("backAll")} data-tooltip={t("back")}>
            <PaperArt.BackChevron className="size-6" />
          </Link>
        )}
        {hasStatus(todo.kind) && (
          <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
            <Checkbox
              size={30}
              aria-label={struck ? t("reopen", { title: todo.title }) : t("mark", { title: todo.title })}
              checked={struck}
              onChange={() => {
                if (optimistic.status !== undefined) setOptimistic((cur) => { const copy = { ...cur }; delete copy.status; return copy; });
                toggle(todo);
              }}
            />
          </label>
        )}
        <div className="min-w-0 flex-1">
          <InlineText
            key={fieldError?.field === "title" ? `error-${fieldError.n}` : "title"}
            value={todo.title} editable label={formT("title")} placeholder={formT(todo.kind === "note" ? "titlePlaceholderNote" : "titlePlaceholder")}
            startEditing={fieldError?.field === "title"} typed={fieldError?.field === "title" ? fieldError.typed : undefined}
            onCommit={(text) => commitField("title", text)} onEditing={typingIn}
            className="py-1 font-hand text-2xl leading-9 break-words"
          >
            <Fit as="h2" text={todo.title} dir="auto" className={`min-w-0 py-1 font-hand text-2xl leading-9 break-words ${struck ? "line-through decoration-2" : ""}`}><Rich text={todo.title} /></Fit>
          </InlineText>
          {fieldError?.field === "title" && <p role="alert" className="text-sm text-danger">{fieldError.message}</p>}
        </div>
        {canStart && (
          <button type="button" className={iconButton} aria-label={t("start")} data-tooltip={t("start")} onClick={startTodo}>
            <Icon e="✍️" />
          </button>
        )}
        <button type="button" className={`${iconButton} ${todo.pinned ? "before:bg-foreground/10" : ""}`} aria-label={todo.pinned ? t("unpin") : t("pin")} data-tooltip={todo.pinned ? t("unpin") : t("pin")} onClick={togglePin}>
          <Icon e="📌" className={`text-xl motion-safe:transition ${todo.pinned ? "-rotate-45 drop-shadow" : "opacity-40 grayscale"}`} />
        </button>
      </div>

      {asking && mode === "view" && (
        <div data-testid="email-step" className="note-drop -mt-2 flex items-center justify-between gap-2 rounded-xl border border-dashed border-foreground/30 bg-foreground/[0.03] py-1 pe-1 ps-4">
          <span>{asking.question}</span>
          <span className="flex">
            <button type="button" className={iconButton} aria-label={t("yes")} data-tooltip={t("yes")} onClick={() => { clearStep(); if (asking.kind === "start") startTodo(); else toggle(todo); }}>
              <Icon e="✅" />
            </button>
            <button type="button" className={iconButton} aria-label={t("notNow")} data-tooltip={t("notNow")} onClick={clearStep}>
              <Icon e="✖️" />
            </button>
          </span>
        </div>
      )}

      <div dir={textDirection(todo.description ?? "", dir)} className="-mt-3 flex items-start gap-3">
        {todo.description && (
          <span data-testid="description-author" className="mt-2.5 flex shrink-0" data-tooltip={writerLabel}>
            <Avatar name={writer.name} url={writer.avatar} />
            <span className="sr-only">{writerLabel}</span>
          </span>
        )}
        <div className="min-w-0 flex-1">
          <InlineText
            key={fieldError?.field === "description" ? `error-${fieldError.n}` : "description"}
            value={todo.description ?? ""} editable={!descriptionSaving} multiline label={formT("description")} placeholder={formT("descriptionPlaceholder")}
            startEditing={fieldError?.field === "description"} typed={fieldError?.field === "description" ? fieldError.typed : undefined}
            onCommit={(text) => commitField("description", text)}
            onEditing={editingDescription}
            className="pt-2 text-xl leading-8 break-words whitespace-pre-wrap"
          >
            {todo.description ? <p dir="auto" data-testid="description" className="pt-2 text-xl leading-8 break-words whitespace-pre-wrap"><Rich text={todo.description} /></p> : null}
          </InlineText>
          {fieldError?.field === "description" && (
            <div role="alert" className="text-sm text-danger">
              <p>{fieldError.message}</p>
              {fieldError.conflict && (
                <div data-testid="conflict" className="mt-1 rounded-lg bg-foreground/5 p-3 text-foreground">
                  <p className="mb-1 text-xs">{formT("currentDescription")}</p>
                  <p className="whitespace-pre-wrap break-words"><Rich text={fieldError.conflict.description || formT("empty")} /></p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
          <div dir={dir} className="-mt-4 flex items-center justify-between gap-3">
            <div className="note-muted text-sm">
              {hasDue(todo.kind) && <DateField status={todo.status} key={`${todo.due_date ?? ""}:${fieldError?.field === "dueDate" ? fieldError.n : 0}`} name="dueDate" initial={todo.due_date ?? ""} onChange={(date) => commitField("dueDate", date)} />}
              {fieldError?.field === "dueDate" && <p role="alert" className="text-danger">{fieldError.message}</p>}
            </div>
            <div className="flex min-w-0 items-center gap-1">
            {todo.assignees.length > 0 && (
              <span data-testid="assigned-summary" className="flex items-center">
                {assignedToMe && <span aria-hidden data-testid="assigned-to-you" className="rounded-full border border-current/40 px-1.5 text-[11px] leading-4 whitespace-nowrap">{t("forYou")}</span>}
                <span className="sr-only">{t("forNames", { names: todo.assignees.map((p) => (p.id === user.id ? t("you") : p.name)).join(", ") })}</span>
              </span>
            )}
            <ul data-testid="people-section" aria-label={t("people")} className="flex min-w-0 flex-wrap justify-end ps-4">
              {todo.people.map((person, i) => {
                const name = person.id === user.id ? t("You") : person.name;
                const label = i === 0 ? t("ownerTip", { name }) : name;
                return (
                  <li key={person.id} data-testid={i === 0 ? "owner" : "person"} className="-ms-4">
                    <button type="button" className="relative flex h-11 w-9 items-center justify-center motion-safe:transition hover:z-10 hover:-translate-y-1 focus-visible:z-10 focus-visible:-translate-y-1" aria-label={label} aria-expanded={people} data-tooltip={label} onClick={() => setPeople(!people)}>
                      <span className="flex rounded-full ring-2 ring-[var(--note)]"><Avatar name={person.name} url={person.avatar} /></span>
                      {todo.assignees.some((a) => a.id === person.id) && <Icon e="🎯" className="!absolute end-0 bottom-0.5 text-xs leading-none" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            {manages && (
              <button type="button" className={iconButton} aria-label={t("share")} aria-expanded={people} data-tooltip={t("share")} onClick={() => setPeople(!people)}>
                <UserPlusGlyph className="size-6" />
              </button>
            )}
            </div>
          </div>

          {people && (
            <section aria-label={t("people")} className="note-drop rounded-xl border border-dashed border-foreground/30 bg-foreground/[0.03] p-3">
              {manages ? (
                <PeoplePanel todo={todo} userId={user.id} warning={sharingWarning(hasEarlierText(activity), activityT)} suggestions={suggestions} user={user.email} onClose={closePeople} />
              ) : (
                <PeopleList todo={todo} userId={user.id} lookup={{ suggestions, user: user.email }} />
              )}
            </section>
          )}

          {/* While a note is being edited nothing else of it is shown, until the edit is saved or discarded. These stay mounted, so what was half typed in them is kept. */}
          <div className="contents">
          <Attachments todo={todo} userId={user.id} />

          <Subtasks subtasks={subtasks} parent={{ id: todo.id, title: todo.title }} userId={user.id} lookup={{ suggestions, user: user.email }} viewingBoard={viewingBoard} deletableIds={deletableIds} />

          <Timeline todoId={todo.id} activity={activity} invitees={activityInvitees} comments={comments} userId={user.id} owner={manages} avatars={avatars}>
            {/* The activity says how the todo got here; this is for screen readers. */}
            {todo.status && <p data-testid="status" className="sr-only">{statusT(todo.status)}</p>}
          </Timeline>
          </div>

          <div className="flex items-center gap-1">
            {mode === "view" && (
              <>
                {movable && (
                  <BoardMenu todoId={todo.id} personalBoards={personalBoards} sharedBoards={sharedBoards} shownPlaceIds={shownPlaceIds} shownSharedIds={shownSharedIds} owner={owner} placeOn={placeOn} changeBoardCard={changeBoardCard} />
                )}
                {manages && (
                  <button type="button" className={`${iconButton} ${movable ? "" : "ms-auto"}`} aria-label={hasStatus(todo.kind) ? t("makeNote") : t("makeTodo")} data-tooltip={hasStatus(todo.kind) ? t("makeNote") : t("makeTodo")} data-testid="kind-button" onClick={() => (hasStatus(todo.kind) ? setMode("kind") : changeKind("todo"))}>
                    <Icon e={hasStatus(todo.kind) ? "📝" : "☑️"} />
                  </button>
                )}
                {manages && <span aria-hidden className={toolDivider} />}
                <StyleMenu todoId={todo.id} shown={shown} styleSaving={styleSaving} first={!(movable || manages)} recolor={owner && !parent} chooseLook={chooseLook} />
                {/* Exporting is not editing the card: it is kept apart from the tools that do. */}
                <span aria-hidden className={toolDivider} />
                <ExportButton scope="card" id={todo.id} board={viewingBoard} panel={`export-${todo.id}`} />
              </>
            )}
            <div className={mode === "view" ? "" : "ms-auto"}>
            <CardDeparture mode={mode} below={below} departing={departing} deletable={deletableIds.includes(todo.id)} member={member} setMode={setMode} close={close} changeKind={changeKind} departTodo={departTodo} />
            </div>
          </div>

      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
