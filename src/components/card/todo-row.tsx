"use client";

import * as PaperArt from "@/components/art/paper";
import { LinkPending } from "@/components/saving/fetch-activity";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { hasStatus } from "@/lib/todos/kinds";
import { todoHref } from "@/lib/todos/boards";
import { tilt } from "@/lib/todos/notes";
import { sharingLabel, type Todo } from "@/lib/todos/view";
import { Avatar } from "@/components/ui/avatar";
import { seedOf } from "@/components/ui/seed";
import { Checkbox } from "@/components/ui/checkbox";
import { useCompletion } from "./completion";
import { useBoardDeletion } from "@/components/board/board-deletion";
import { useBoardSelection } from "@/components/board/board-selection";
import { SyncCue, SyncGlitter, usePendingNotes } from "./pending-notes";
import { DueDate } from "./due-date";
import { FrameMark } from "./frame";
import { Rich } from "@/components/ui/rich";
import { Assignees, Count } from "./subtasks";
import { useArranging, useCrossing, usePin } from "@/components/board/bricks";
import { SearchLine } from "@/components/search/board-search";
import { Fit } from "@/components/board/fit-title";
import { Icon, type IconName } from "@/components/ui/icon";
import { useTranslations } from "next-intl";
import { smallCount } from "@/components/ui/class-names";

const statusIcons = { accepted: "🤝", in_progress: "✍️" } as const;

/** An emoji standing in for a line of text, which stays as its tooltip and for screen readers. */
function Mark({ icon, label }: { icon: IconName; label: string }) {
  return (
    <span className="flex h-7 min-w-6 items-center justify-center text-base" data-tooltip={label}>
      <Icon e={icon} />
      <span className="sr-only">{label}</span>
    </span>
  );
}

// A press on the pin is not the start of a drag.
const stopDrag = { onMouseDown: (e: React.SyntheticEvent) => e.stopPropagation(), onPointerDown: (e: React.SyntheticEvent) => e.stopPropagation(), onTouchStart: (e: React.SyntheticEvent) => e.stopPropagation(), onKeyDown: (e: React.KeyboardEvent) => e.stopPropagation() };

/** One sticky note on the board. */
export function TodoNote({ todo: rawTodo, subtasks, comments, parentTitle, userId, sharedBoard = null, viewingBoard = sharedBoard, origin = null }: { todo: Todo; subtasks: Todo[]; comments: number; parentTitle?: string; userId: string; sharedBoard?: string | null; viewingBoard?: string | null; origin?: string | null }) {
  const { dirtyOf } = usePendingNotes();
  const patch = dirtyOf(rawTodo.id, viewingBoard);
  const todo = patch ? { ...rawTodo, ...patch } : rawTodo;
  const t = useTranslations("note");
  const sharing = useTranslations("sharing");
  const status = useTranslations("status");
  const { crossing, reopening, toggle } = useCompletion();
  const item = useRef<HTMLLIElement>(null);
  // Dragging: by mouse or a press and hold on the note, and by keyboard from a handle that shows when it is focused.
  const arranging = useArranging() && todo.status !== "done";
  const over = useCrossing();
  const pin = usePin();
  const deletion = useBoardDeletion();
  const selection = useBoardSelection();
  const selecting = selection.selecting;
  const chosen = selection.selected.has(rawTodo.id);
  const [asking, setAsking] = useState(false);
  const dropKind = over?.id === todo.id ? over.kind : null;
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: todo.id, disabled: !arranging });
  const { onKeyDown, ...pointer } = listeners ?? {};
  const isCrossing = crossing.has(todo.id);
  const isReopening = reopening.has(todo.id);
  const done = todo.status === "done";
  const struck = (done && !isReopening) || isCrossing;

  useLayoutEffect(() => {
    // Only a note that was just written drops on. The rest are already on the board.
    if (Date.now() - Date.parse(todo.created_at) < 5000) item.current?.classList.add("note-drop");
  }, [todo.created_at]);

  const label = sharingLabel(todo, userId, sharing);
  // On a shared board every member must see the same card, so the faces don't depend on who is looking: the owner and everyone else are always shown.
  const onShared = sharedBoard !== null;
  const others = todo.people.slice(1).filter((p) => onShared || p.id !== userId);
  const theirOwner = onShared || todo.owner.id !== userId;
  const statusIcon = todo.status === "accepted" || todo.status === "in_progress" ? statusIcons[todo.status] : undefined;
  const labelIcon = label === sharing("waiting") ? ("⏳" as const) : label === sharing("declined") ? ("🚫" as const) : undefined;
  // A small note is its title and nothing else.
  const small = todo.size === "small";
  const hasFooter = !small && !!(statusIcon || labelIcon || theirOwner || others.length > 0 || todo.due_date);
  const large = todo.size === "large";
  const href = todoHref(todo.id, sharedBoard, !!todo.parentId, origin);
  // The owner deletes; anyone else on the note leaves it.
  const departure = todo.role === "owner" ? "delete" : "leave";
  const departureButton = (inFooter: boolean) => (
    <button type="button" data-testid="delete" aria-label={t(departure === "delete" ? "delete" : "leave", { title: todo.title })} data-tooltip={t(departure === "delete" ? "deleteTip" : "leaveTip")} onClick={() => setAsking(true)} {...stopDrag} className={`${inFooter ? `relative -mx-1 shrink-0 ${todo.due_date ? "" : "ms-auto"} ${selecting ? "invisible" : ""}` : "absolute bottom-0 right-0 z-10"} grid size-8 place-items-center rounded-full opacity-0 motion-safe:transition hover:scale-110 focus-visible:opacity-100 group-hover/note:opacity-80 [@media(hover:none)]:opacity-70`}><Icon e={departure === "delete" ? "🗑️" : "👋"} className="text-base drop-shadow-sm" /></button>
  );
  // A note taken off the board (waiting for its Undo, or on its way out) is not drawn.
  if (deletion.hidden.has(todo.id) || selection.hidden.has(todo.id)) return null;

  return (
    <li ref={(el) => { item.current = el; setNodeRef(el); }} {...pointer} style={{ transform: isDragging ? undefined : CSS.Translate.toString(transform), transition: isDragging ? undefined : transition }} data-testid="todo" data-pinned={todo.pinned ? "true" : "false"} data-id={todo.id} data-seed={JSON.stringify(seedOf(todo, subtasks, userId, todo.parentId && parentTitle ? { id: todo.parentId, title: parentTitle } : null))} data-size={todo.size ?? undefined} className={`group/note ${isCrossing ? "note-crossing" : ""} ${large ? "col-span-2" : ""} ${isDragging ? "relative z-30" : ""}`}>
      <div
        data-color={todo.color}
        data-paper={todo.paper}
        data-status={todo.status}
        data-dirty={patch ? "true" : undefined}
        data-testid="note"
        className={`note tilt lifts relative flex min-h-16 flex-col ${isDragging ? "brightness-0 opacity-40 dark:opacity-30 dark:invert" : ""} ${chosen ? "outline-3 outline-offset-4 outline-(--select-ring)" : ""}`}
        style={{ "--tilt": `${tilt(todo.id)}deg` } as React.CSSProperties}
      >
        <FrameMark frame={todo.frame} />
        {/* In select mode the whole note is one switch: nothing under it opens, ticks, pins or deletes. */}
        {selecting && (
          <button type="button" data-testid="note-select" aria-pressed={chosen} aria-label={t("select", { title: todo.title })} onClick={() => {
            // Unselecting the last card ends select mode and takes this button away, so the focus goes to the note's link.
            const last = chosen && selection.selected.size === 1;
            selection.toggle(todo.id);
            if (last) requestAnimationFrame(() => item.current?.querySelector<HTMLElement>('[data-testid="note-link"]')?.focus());
          }} className="absolute inset-0 z-30 cursor-pointer rounded-[inherit] focus-visible:outline-2 focus-visible:outline-offset-4" />
        )}
        {patch && <SyncGlitter />}
        {dropKind && (
          <span aria-hidden data-testid="crossing" data-kind={dropKind} className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-0.5 rounded-[inherit] text-center text-xs font-semibold outline-2 [outline-offset:3px] ${dropKind === "leave" ? "bg-amber-500/15 outline-amber-500/60" : "bg-emerald-500/15 outline-emerald-500/60"}`}>
            <span className="flex flex-col items-center gap-0.5 rounded-lg bg-background/90 px-2 py-1 text-foreground shadow">
              <Icon e="📌" className="text-3xl" />
              {dropKind === "pin" && t("dropPin")}
              {dropKind === "unpin" && t("dropUnpin")}
              {dropKind === "leave" && t("dropLeave")}
            </span>
          </span>
        )}
        {arranging && (
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            onKeyDown={onKeyDown as React.KeyboardEventHandler<HTMLButtonElement>}
            aria-label={t("move", { title: todo.title })}
            data-testid="move"
            className="sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:end-1 focus-visible:top-1 focus-visible:z-20 focus-visible:flex focus-visible:size-7 focus-visible:items-center focus-visible:justify-center focus-visible:rounded-full focus-visible:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-foreground"
          >
            <span aria-hidden>⠿</span>
          </button>
        )}
        {/* The pin sits at the center of the top border: pressing it pins or unpins, and never opens the note or starts a drag. */}
        {selecting ? null : todo.pinned ? (
          <>
            <button type="button" data-testid="pushpin" aria-label={t("unpin", { title: todo.title })} data-tooltip={t("unpinTip")} onClick={() => pin(todo, false)} {...stopDrag} className="group/pin absolute -top-[36px] left-1/2 z-10 flex size-10 -translate-x-1/2 cursor-pointer items-center justify-center">
              <span aria-hidden className="-rotate-12 text-[28px] drop-shadow motion-safe:transition motion-safe:duration-200 group-hover/pin:-translate-y-2 group-hover/pin:rotate-6 group-hover/pin:scale-110 group-focus-visible/pin:-translate-y-2 group-focus-visible/pin:rotate-6"><Icon e="📌" /></span>
            </button>
            <span className="sr-only">{t("pinned")}</span>
          </>
        ) : (
          !isDragging && !done && (
            <button type="button" data-testid="pin" aria-label={t("pin", { title: todo.title })} data-tooltip={t("pinTip")} onClick={() => pin(todo, true)} {...stopDrag} className="group/pin absolute -top-[36px] left-1/2 z-10 flex size-10 -translate-x-1/2 cursor-pointer items-center justify-center opacity-0 motion-safe:transition-opacity focus-visible:opacity-100 group-hover/note:opacity-100 [@media(hover:none)]:opacity-100">
              {/* On a touch screen the pin is not drawn, only a faint red glow on the border says where to tap. */}
              <span aria-hidden data-testid="pin-hint" className="pointer-events-none absolute top-[calc(100%-4px)] left-1/2 hidden h-2 w-9 -translate-x-1/2 rounded-b-full bg-[rgb(200_35_30/0.13)] motion-safe:transition group-active/pin:bg-[rgb(200_35_30/0.35)] [@media(hover:none)]:block" />
              <span aria-hidden data-pin-icon className="[@media(hover:none)]:opacity-0 [@media(hover:none)]:group-active/pin:opacity-100 -rotate-12 text-[28px] opacity-60 grayscale motion-safe:transition motion-safe:duration-200 group-active/pin:translate-y-2 group-hover/pin:translate-y-1.5 group-hover/pin:rotate-0 group-hover/pin:opacity-100 group-hover/pin:grayscale-0 group-focus-visible/pin:translate-y-1.5 group-focus-visible/pin:rotate-0 group-focus-visible/pin:opacity-100 group-focus-visible/pin:grayscale-0"><Icon e="📌" /></span>
            </button>
          )
        )}
        {/* Delete (or Leave) sits low on the right: pressing it asks once, in place, and never opens the note or starts a drag. */}
        {!isDragging && !isCrossing && !selecting && (asking ? (
          <span role="group" aria-label={t(departure === "delete" ? "deleteAsk" : "leaveAsk", { title: todo.title })} data-testid="delete-confirm" {...stopDrag} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Escape") setAsking(false); }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setAsking(false); }} className="absolute inset-0 z-20 flex items-center justify-center gap-2 rounded-[inherit] bg-black/25 text-[#2b2b2b] backdrop-blur-[1px]">
            <button type="button" autoFocus data-testid="delete-yes" aria-label={t(departure === "delete" ? "deleteYes" : "leaveYes")} data-tooltip={t(departure === "delete" ? "deleteYes" : "leaveYes")} onClick={() => { setAsking(false); deletion.remove({ id: todo.id, title: todo.title }, departure); }} className="grid size-11 place-items-center rounded-full bg-[#f6a6a1] shadow-md ring-2 ring-white/80 motion-safe:transition hover:scale-110 hover:bg-[#f2918b] active:scale-95"><Icon e={departure === "delete" ? "🗑️" : "👋"} className="text-2xl" /></button>
            <button type="button" data-testid="delete-no" aria-label={t("deleteNo")} data-tooltip={t("deleteNo")} onClick={() => setAsking(false)} className="grid size-11 place-items-center rounded-full bg-white shadow-md ring-2 ring-white/80 motion-safe:transition hover:scale-110 active:scale-95"><PaperArt.Undo className="size-6" /></button>
          </span>
        ) : null)}
        {/* Under the select switch nothing can be reached by keyboard either. */}
        <div inert={selecting} className="flex items-start">
          {hasStatus(todo.kind) && (
            <label data-testid="complete" className="mt-1 flex size-11 shrink-0 cursor-pointer items-center justify-center">
              <Checkbox
                aria-label={struck ? t("reopen", { title: todo.title }) : t("markDone", { title: todo.title })}
                checked={struck}
                onChange={() => toggle(todo, 600)}
              />
            </label>
          )}
          <Link href={href} scroll={false} data-testid="note-link" onClick={(e) => { if (e.shiftKey || e.metaKey || e.ctrlKey) { e.preventDefault(); selection.start(todo.id); } }} className={`flex min-h-13 min-w-0 flex-1 flex-col justify-center gap-1 pb-2 pe-3 break-words ${hasStatus(todo.kind) ? "" : "ps-4"} ${todo.pinned && parentTitle ? "pt-4" : "pt-2"}`}><LinkPending />
            {parentTitle && <span dir="auto" data-testid="note-parent" className="note-muted truncate text-xs">{t("inParent")} <Rich text={parentTitle} /></span>}
            <Fit text={todo.title} dir="auto" data-testid="note-title" className={`min-w-0 font-hand ${large ? "text-2xl leading-8" : small ? "text-lg leading-6" : "text-xl leading-7"} break-words ${struck ? "line-through decoration-2" : ""}`}><Rich text={todo.title} /></Fit>
            <SearchLine noteId={todo.id} listed={small ? [] : subtasks.slice(0, 4).map((s) => s.id)} />
            {todo.description && !small && <span dir="auto" data-testid="note-description" className={`note-muted ${large ? "line-clamp-6 text-sm" : "line-clamp-2 text-xs"}`}><Rich text={todo.description} /></span>}
            {!small && (todo.subtasks.total > 0 || todo.assignees.length > 0 || comments > 0 || todo.attachments.length > 0) && (
              <span data-testid="note-meta" className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <Count subtasks={todo.subtasks} />
                {comments > 0 && (
                  <span data-testid="note-comments" className={smallCount} data-tooltip={t("comments", { count: comments })}>
                    <span aria-hidden><Icon e="💬" /> {comments}</span>
                    <span className="sr-only">{t("comments", { count: comments })}</span>
                  </span>
                )}
                {todo.attachments.length > 0 && (
                  <span data-testid="note-attachments" className={smallCount} data-tooltip={t("attachments", { count: todo.attachments.length })}>
                    <span aria-hidden><Icon e="📎" /> {todo.attachments.length}</span>
                    <span className="sr-only">{t("attachments", { count: todo.attachments.length })}</span>
                  </span>
                )}
                <Assignees people={todo.assignees} userId={userId} />
              </span>
            )}
          </Link>
        </div>
        {!small && subtasks.length > 0 && (
          <ul inert={selecting} data-testid="note-subtasks" className="flex flex-col pe-1 pb-1 ps-5">
            {subtasks.slice(0, 4).map((sub) => {
              const ticked = (sub.status === "done" && !reopening.has(sub.id)) || crossing.has(sub.id);
              const theirs = sub.assignees.length > 0 && !sub.assignees.some((p) => p.id === userId);
              return (
                <li key={sub.id} data-sub-id={sub.id} className="flex items-center">
                  {hasStatus(sub.kind) ? (
                    <label className={`flex size-8 shrink-0 items-center justify-center ${theirs ? "opacity-40" : "cursor-pointer"}`} data-tooltip={theirs ? t("forWho", { names: sub.assignees.map((p) => p.name).join(", ") }) : undefined}>
                      <Checkbox size={17} aria-label={ticked ? t("reopen", { title: sub.title }) : t("markDone", { title: sub.title })} checked={ticked} disabled={theirs} onChange={() => toggle(sub)} />
                    </label>
                  ) : (
                    <span aria-hidden className="flex size-8 shrink-0 items-center justify-center leading-none">•</span>
                  )}
                  <Link dir="auto" href={href} scroll={false} tabIndex={-1} className={`min-w-0 flex-1 truncate py-1 font-hand text-sm ${ticked ? "line-through opacity-60" : ""}`}><Rich text={sub.title} /></Link>
                </li>
              );
            })}
            {subtasks.length > 4 && <li className="note-muted ps-8 text-xs">{t("more", { count: subtasks.length - 4 })}</li>}
          </ul>
        )}
        {/* Who it's from or shared with is said by the faces. A label without an icon is for screen readers only. */}
        {label && !labelIcon && <span className="sr-only">{label}</span>}
        {/* The bin sits in the footer row, after the due date, so it lines up with the faces and icons. Without a footer it sits at the corner. */}
        {!isDragging && !isCrossing && !asking && !selecting && !hasFooter && departureButton(false)}
        {hasFooter && (
          <div inert={selecting} data-testid="note-footer" className="flex min-h-9 flex-wrap items-center gap-1 pe-3 pb-2 ps-3">
            {theirOwner && (
              <span data-testid="note-owner" className="flex shrink-0" data-tooltip={t("ownerTip", { name: todo.owner.name })}>
                <Avatar name={todo.owner.name} url={todo.owner.avatar} size={26} />
              </span>
            )}
            {others.length > 0 && (
              <span className="flex items-center -space-x-1.5">
                {others.slice(0, 3).map((p) => <Avatar key={p.id} name={p.name} url={p.avatar} size={26} />)}
                {others.length > 3 && <span className="ps-2.5 text-xs">+{others.length - 3}</span>}
              </span>
            )}
            {statusIcon && todo.status && <Mark icon={statusIcon} label={status(todo.status)} />}
            {label && labelIcon && <Mark icon={labelIcon} label={label} />}
            {todo.due_date && (
              <span data-testid="note-due" className="note-muted ms-auto shrink-0 ps-1 text-xs leading-none whitespace-nowrap">
                <DueDate date={todo.due_date} status={todo.status} compact />
              </span>
            )}
            {/* In select mode the bin stays in the row, unseen, so the footer keeps its height. */}
            {!isDragging && !isCrossing && !asking && departureButton(true)}
          </div>
        )}
        {patch && <SyncCue />}
      </div>
    </li>
  );
}
