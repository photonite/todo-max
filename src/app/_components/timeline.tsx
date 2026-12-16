"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { addComment, deleteComment, editComment, markCommentsRead } from "../actions";
import { EmojiPicker } from "./emoji-picker";
import { useUnsaved } from "./unsaved";
import { changedText, sentence, type ActivityRow } from "@/lib/todos/activity";
import { isBlank, timeline, tokenize, type CommentRow, type TimelineItem } from "@/lib/todos/timeline";
import type { Profiles } from "@/lib/todos/view";
import { Avatar } from "./avatar";
import { iconButton, quiet, smallIconButton } from "./buttons";
import { Rich } from "./rich";

const FIRST = 5;
const PAGE = 10;

// The same dashed line to write on as editing a description.
const field = "field-sizing-content max-h-48 min-h-11 w-full resize-none rounded-none border-0 border-b border-dashed border-current/35 bg-transparent px-0 py-2 text-base leading-6 outline-none placeholder:text-current/50 focus:border-solid focus:border-current/70";

/** Only as much of the date as is needed: the time today, the day this year, the year before that. */
function when(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return date.toLocaleDateString([], { day: "numeric", month: "short", year: date.getFullYear() === now.getFullYear() ? undefined : "numeric" });
}

function Body({ text }: { text: string }) {
  return (
    <p data-testid="comment-body" className="break-words whitespace-pre-wrap [overflow-wrap:anywhere]">
      {tokenize(text).map((t, i) =>
        t.type === "text" ? (
          <Rich key={i} text={t.text} />
        ) : t.type === "link" ? (
          <a key={i} href={t.href} target="_blank" rel="noopener noreferrer" className="underline">{t.text}</a>
        ) : (
          <a key={i} href={t.href} target="_blank" rel="noopener noreferrer" data-testid="file-chip" className="inline-flex items-center gap-1 rounded-md border border-foreground/25 px-1.5 align-baseline text-sm hover:bg-foreground/10">
            <span aria-hidden>{{ "Google Doc": "📝", "Google Sheet": "📊", "Google Slides": "📽️", "Google Drive": "📁" }[t.label]}</span>
            {t.label}
          </a>
        ),
      )}
    </p>
  );
}

function Event({ row, userId }: { row: ActivityRow; userId: string }) {
  const text = changedText(row);
  return (
    <li data-testid="activity-entry" data-kind={row.kind} className="note-muted flex gap-2 text-xs">
      <span aria-hidden className="flex w-7 shrink-0 justify-center">·</span>
      <div className="min-w-0 flex-1">
        <p className="break-words">
          <span>{sentence(row, userId)}</span>
          <time className="ml-1 opacity-75" dateTime={row.created_at} suppressHydrationWarning>{when(row.created_at)}</time>
        </p>
        {text && (
          <details>
            <summary className="flex min-h-8 w-fit cursor-pointer items-center underline">Show changes</summary>
            <div className="rounded-md bg-foreground/5 p-2 break-words">
              <p className="whitespace-pre-wrap line-through">{text.previous}</p>
              <p className="mt-1 whitespace-pre-wrap">{text.next}</p>
            </div>
          </details>
        )}
      </div>
    </li>
  );
}

function Comment({ comment, userId, owner, avatar, editing, onEditing }: { comment: CommentRow & { body: string }; userId: string; owner: boolean; avatar: string | null; editing: boolean; onEditing: (editing: boolean) => void }) {
  const [deleting, setDeleting] = useState(false);
  const mode = editing ? "edit" : deleting ? "delete" : "view";
  const input = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const mine = comment.author_id === userId;
  useUnsaved(() => editing && draft !== comment.body);

  function run(action: () => ReturnType<typeof editComment>) {
    setError(undefined);
    startTransition(async () => {
      const result = await action();
      if (result.error) return setError(result.error);
      setDeleting(false);
      onEditing(false);
    });
  }
  const save = () => {
    if (!pending && !isBlank(draft)) run(() => editComment(comment.id, draft));
  };

  return (
    // Like a chat: what you said is on the right, what others said is on the left.
    <li data-testid="comment" data-mine={mine || undefined} className={`group flex gap-2 ${mine ? "flex-row-reverse pl-6" : "pr-6"}`}>
      <Avatar name={comment.author_name} url={avatar} />
      <div className="min-w-0 flex-1">
        {mode === "edit" ? (
          <div className="mt-1">
            <div className="flex items-end gap-1">
            <textarea
              ref={input}
              autoFocus
              aria-label="Edit your comment"
              className={field}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") onEditing(false);
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
              }}
            />
            <EmojiPicker input={input} onChange={setDraft} />
            </div>
            <div className={`flex -space-x-2 ${mine ? "justify-end" : ""}`}>
              <button type="button" className={smallIconButton} disabled={pending || isBlank(draft)} aria-label="Save" data-tooltip="Save" onClick={save}>
                <span aria-hidden>✅</span>
              </button>
              <button type="button" className={smallIconButton} disabled={pending} aria-label="Cancel" data-tooltip="Cancel" onClick={() => onEditing(false)}>
                <span aria-hidden>✖️</span>
              </button>
            </div>
          </div>
        ) : (
          <div className={`slip w-fit max-w-full px-3 py-2 text-base leading-6 ${mine ? "slip-mine ml-auto" : ""}`}>
            <Body text={comment.body} />
          </div>
        )}
        <div className={`flex min-h-6 items-center gap-1 ${mine ? "flex-row-reverse" : ""}`}>
          <p className={`min-w-0 text-[11px] leading-4 break-words`}>
            <span className="font-medium">{mine ? "You" : comment.author_name}</span>
            <time className="note-muted ml-1" dateTime={comment.created_at} suppressHydrationWarning>{when(comment.created_at)}</time>
            {comment.edited_at && <span className="note-muted ml-1">· edited</span>}
          </p>
          {mode === "view" && (mine || owner) && (
            // With a mouse they wait until you reach for the comment. A touch screen has no hover, so there they stay.
            <span data-testid="comment-actions" className="-my-1.5 flex -space-x-2 motion-safe:transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-within:opacity-100">
              {mine && (
                <button type="button" className={smallIconButton} aria-label="Edit comment" data-tooltip="Edit" onClick={() => { setDraft(comment.body); setError(undefined); onEditing(true); }}>
                  <span aria-hidden>✏️</span>
                </button>
              )}
              <button type="button" className={smallIconButton} aria-label="Delete comment" data-tooltip="Delete" onClick={() => { setError(undefined); setDeleting(true); }}>
                <span aria-hidden>🗑️</span>
              </button>
            </span>
          )}
          {mode === "delete" && (
            <span className="-my-1.5 flex items-center -space-x-2">
              <span className="pr-3 text-xs">Delete?</span>
              <button type="button" className={smallIconButton} disabled={pending} aria-label="Confirm" data-tooltip="Yes, delete" onClick={() => run(() => deleteComment(comment.id))}>
                <span aria-hidden>✅</span>
              </button>
              <button type="button" className={smallIconButton} disabled={pending} aria-label="Cancel" data-tooltip="Cancel" onClick={() => setDeleting(false)}>
                <span aria-hidden>✖️</span>
              </button>
            </span>
          )}
        </div>
        {error && <p role="alert" className="mt-1 text-xs text-danger">{error}</p>}
      </div>
    </li>
  );
}

function Composer({ todoId, hidden, onPosted }: { todoId: string; hidden: boolean; onPosted: () => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLTextAreaElement>(null);
  useUnsaved(() => !isBlank(text));

  function send() {
    if (pending || isBlank(text)) return;
    setError(undefined);
    startTransition(async () => {
      try {
        const result = await addComment(todoId, text);
        if (result.error) return setError(result.error);
        setText("");
        onPosted();
      } catch {
        setError("Couldn't post your comment. Please try again.");
      }
    });
  }

  const change = (value: string) => {
    setText(value);
    setError(undefined);
  };

  // Hidden rather than unmounted, so a half-written comment is still here after editing another.
  return (
    <div className="mt-4" hidden={hidden}>
      <div className="flex items-end gap-1">
        <textarea
          ref={input}
          rows={1}
          aria-label="Write a comment"
          placeholder="Write something…"
          className={field}
          value={text}
          readOnly={pending}
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
          }}
        />
        <EmojiPicker input={input} onChange={change} />
        <button type="button" className={iconButton} aria-label="Send" data-tooltip="Send" disabled={pending || isBlank(text)} onClick={send}>
          <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.5 3.8 3.6 10.3l6.6 3 3.1 6.9 7.2-16.4ZM10.4 13.2l4.3-4" />
          </svg>
        </button>
      </div>
      {error && <p role="alert" className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

/** While the todo is on screen in a visible tab, its comment notification counts as read. */
function useMarkRead(todoId: string, latestComment: number) {
  useEffect(() => {
    const read = () => {
      if (document.visibilityState === "visible") void markCommentsRead(todoId);
    };
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, [todoId, latestComment]);
}

/** What has happened on the todo and what people said about it, oldest first. */
export function Timeline({
  todoId,
  activity,
  comments,
  userId,
  owner,
  avatars,
  children,
}: {
  todoId: string;
  activity: ActivityRow[];
  comments: CommentRow[];
  userId: string;
  owner: boolean;
  avatars: Profiles;
  children: React.ReactNode;
}) {
  const [shown, setShown] = useState(FIRST);
  const [editing, setEditing] = useState<number | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const items = timeline(activity, comments);
  const older = Math.min(PAGE, items.length - shown);
  const latestComment = comments.reduce((max, c) => Math.max(max, c.id), 0);
  useMarkRead(todoId, latestComment);

  const scrollWhenItLands = useRef<number | null>(null);
  useEffect(() => {
    if (scrollWhenItLands.current === null || latestComment <= scrollWhenItLands.current) return;
    scrollWhenItLands.current = null;
    list.current?.lastElementChild?.scrollIntoView({ block: "nearest" });
  }, [latestComment]);

  const entry = (item: TimelineItem) =>
    item.type === "event" ? (
      <Event key={item.key} row={item.event} userId={userId} />
    ) : (
      <Comment key={item.key} comment={item.comment} userId={userId} owner={owner} avatar={(item.comment.author_id && avatars.get(item.comment.author_id)?.avatar) || null} editing={editing === item.comment.id} onEditing={(on) => setEditing(on ? item.comment.id : null)} />
    );

  return (
    <section data-testid="activity" aria-label="Activity" className="rounded-xl bg-foreground/5 p-4 text-sm">
      {children}
      {items.length > FIRST && (
        <div className="mb-2 flex gap-2">
          {older > 0 && (
            <button type="button" className={`${quiet} note-muted flex-1`} onClick={() => setShown(shown + older)}>
              Show {older} older
            </button>
          )}
          {shown > FIRST && (
            <button type="button" className={`${quiet} note-muted flex-1`} onClick={() => setShown(FIRST)}>
              Show less
            </button>
          )}
        </div>
      )}
      {items.length === 0 ? (
        <p className="note-muted">No activity yet</p>
      ) : (
        <ol ref={list} className="flex flex-col gap-3">
          {items.slice(-shown).map(entry)}
        </ol>
      )}
      <Composer todoId={todoId} hidden={items.slice(-shown).some((i) => i.type === "comment" && i.comment.id === editing)} onPosted={() => (scrollWhenItLands.current = latestComment)} />
    </section>
  );
}
