"use client";

import { Children, useEffect, useLayoutEffect, useRef, useState, type ReactElement } from "react";
import { IntlMessageFormat } from "intl-messageformat";
import { useLocale, useTranslations } from "next-intl";
import { dayTag } from "@/lib/todos/activity";
import { intlTag } from "@/i18n/translate";
import { directionOf } from "@/i18n/locales";
import type { Kind } from "@/lib/todos/kinds";
import { postTrackedSave } from "@/lib/form-operations/client-request";
import { createClient } from "@/lib/supabase/client";
import { EmojiPicker } from "./emoji-picker";
import { AttachBox } from "./attachments";
import { useUnsaved } from "./unsaved";
import { activityMessage, activityName, changedText, type ActivityInvitee, type ActivityRow } from "@/lib/todos/activity";
import { isBlank, timeline, tokenize, type CommentRow, type TimelineItem } from "@/lib/todos/timeline";
import type { Profiles } from "@/lib/todos/view";
import { Avatar } from "./avatar";
import { iconButton, smallIconButton } from "./buttons";
import { Rich } from "./rich";
import { Icon, type IconName } from "./icon";
import { RESET_TODO } from "./close-todo";
import { useTodoComposerSave } from "./use-todo-composer-save";
import { useTrackedAction } from "./use-tracked-action";
import { useOperations } from "./operation-provider";

const FIRST = 5;
const PAGE = 10;

// The same dashed line to write on as editing a description.
const field = "field-sizing-content max-h-48 min-h-11 w-full resize-none rounded-none border-0 border-b border-dashed border-current/35 bg-transparent px-0 py-2 text-base leading-6 outline-none placeholder:text-current/50 focus:border-solid focus:border-current/70";

/** Only as much of the date as is needed: the time today, the day this year, the year before that. */
function when(iso: string, tag: string) {
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return date.toLocaleTimeString(tag, { hour: "numeric", minute: "2-digit" });
  return date.toLocaleDateString(tag, { day: "numeric", month: "short", year: date.getFullYear() === now.getFullYear() ? undefined : "numeric" });
}

function Body({ text }: { text: string }) {
  return (
    <p dir="auto" data-testid="comment-body" className="break-words whitespace-pre-wrap [overflow-wrap:anywhere]">
      {tokenize(text).map((t, i) =>
        t.type === "text" ? (
          <Rich key={i} text={t.text} />
        ) : t.type === "link" ? (
          <a key={i} href={t.href} target="_blank" rel="noopener noreferrer" className="underline"><Rich text={t.text} /></a>
        ) : (
          <a key={i} href={t.href} target="_blank" rel="noopener noreferrer" data-testid="file-chip" className="inline-flex items-center gap-1 rounded-md border border-foreground/25 px-1.5 align-baseline text-sm hover:bg-foreground/10">
            <Icon e={({ "Google Doc": "📝", "Google Sheet": "📊", "Google Slides": "📽️", "Google Drive": "📁" } as const)[t.label]} />
            {t.label}
          </a>
        ),
      )}
    </p>
  );
}

const eventIcons: Record<ActivityRow["kind"], IconName> = {
  created: "✨", renamed: "✏️", due_date: "📅", description: "📝",
  started: "✍️", done: "✅", reopened: "🔄", undone: "🔄",
  accepted: "🤝", joined: "🤝", left: "👋", removed: "🚫",
  invited: "✉️", withdrew: "✖️", declined: "🚫",
  link_on: "🔗", link_replaced: "🔗", link_off: "🔗",
  comment_edited: "💬", comment_deleted: "💬",
  subtask_added: "➕", subtask_done: "✅", subtask_reopened: "🔄", subtask_deleted: "🗑️",
  assigned: "🎯", unassigned: "🎯",
  attached: "📎", detached: "📎",
  kind_changed: "📝",
  pinned: "📌",
  unpinned: "📌",
};

export function Event({ row, userId, avatar, subjectAvatar, invitee }: { row: ActivityRow; userId: string; avatar: string | null; subjectAvatar: string | null; invitee?: ActivityInvitee }) {
  const t = useTranslations("activity");
  const locale = useLocale();
  const text = changedText(row, t);
  const message = activityMessage(row, userId, t, dayTag(locale), locale !== "en", invitee?.display_name);
  const person = (value: string | number, name: string | undefined, url: string | null, key: string) =>
    typeof value === "string" && name ? (
      <span key={key} className="inline-flex items-center gap-1 align-middle">
        <Avatar name={name} url={url} size={16} /><bdi><Rich text={value} /></bdi>
      </span>
    ) : value;
  const actor = row.actor_id ? activityName(row.actor_name) : undefined;
  const subject = row.subject_id ? activityName(row.subject_name) : undefined;
  const inviteeName = activityName(invitee?.display_name);
  const pattern: unknown = t.raw(message.key);
  if (typeof pattern !== "string") throw new Error(`Invalid activity message: ${message.key}`);
  const parts = new IntlMessageFormat(pattern, locale).format<ReactElement>({
    ...message.values,
    ...(message.values.who !== undefined && { who: person(message.values.who, actor, avatar, "actor") }),
    ...(message.values.target !== undefined && { target: person(message.values.target, subject, subjectAvatar, "target") }),
    ...(message.values.name !== undefined && { name: person(message.values.name, subject, subjectAvatar, "name") }),
    ...(message.values.email !== undefined && { email: person(message.values.email, inviteeName, invitee?.avatar_url ?? null, "invitee") }),
  });
  const line = (
    <>
      <span>{Children.map(parts, (part) => typeof part === "string" ? <Rich text={part} /> : part)}</span>{" "}
      <bdi><time className="ms-1 opacity-75" dateTime={row.created_at} suppressHydrationWarning>{when(row.created_at, intlTag(locale))}</time></bdi>
    </>
  );
  return (
    <li data-testid="activity-entry" data-kind={row.kind} dir={directionOf(locale)} className="note-muted flex gap-2 text-xs">
      <span className="flex w-7 shrink-0 justify-center text-sm leading-4"><Icon e={eventIcons[row.kind]} /></span>
      <div className="min-w-0 flex-1">
        {text ? (
          <details className="group">
            <summary className="cursor-pointer list-none rounded break-words [&::-webkit-details-marker]:hidden">
              {line}
              <span aria-hidden className="ms-1 inline-block motion-safe:transition-transform group-open:rotate-90">›</span>
            </summary>
            <div className="mt-1 rounded-md bg-foreground/5 p-2 break-words">
              <p className="whitespace-pre-wrap line-through"><Rich text={text.previous} /></p>
              <p className="mt-1 whitespace-pre-wrap"><Rich text={text.next} /></p>
            </div>
          </details>
        ) : (
          <p className="break-words">{line}</p>
        )}
      </div>
    </li>
  );
}

function Comment({ comment, userId, owner, avatar, editing, onEditing }: { comment: CommentRow & { body: string }; userId: string; owner: boolean; avatar: string | null; editing: boolean; onEditing: (editing: boolean) => void }) {
  const t = useTranslations("timeline");
  const c = useTranslations("common");
  const tag = intlTag(useLocale());
  const [deleting, setDeleting] = useState(false);
  const mode = editing ? "edit" : deleting ? "delete" : "view";
  const input = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState("");
  const action = useTrackedAction("comment");
  const editPending = action.pending(`edit:${comment.id}`);
  const deletePending = action.pending(`delete:${comment.id}`);
  const pending = editPending || deletePending;
  const mine = comment.author_id === userId;
  useUnsaved(() => editing && !editPending && draft !== comment.body);

  const save = () => {
    if (!pending && !isBlank(draft)) action.run({
      key: `edit:${comment.id}`,
      label: t("editComment"),
      path: `/api/form-saves/comments/${comment.id}/edit`,
      fields: { body: draft },
      snapshot: { kind: "comment-edit", comment: String(comment.id), body: draft },
      rejected: c("tryAgain"),
      onSuccess: () => onEditing(false),
    });
  };

  return (
    // Like a chat: what you said is on the right, what others said is on the left.
    <li data-testid="comment" data-mine={mine || undefined} className={`group flex gap-2 ${mine ? "flex-row-reverse ps-6 rtl:flex-row rtl:ps-0 rtl:pe-6" : "pe-6"}`}>
      <Avatar name={comment.author_name} url={avatar} />
      <div className="min-w-0 flex-1">
        {mode === "edit" ? (
          <div className="mt-1">
            <div className="flex items-end gap-1">
            <textarea
              ref={input}
              autoFocus
              dir="auto"
              aria-label={t("editYours")}
              className={field}
              value={draft}
              readOnly={editPending}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") onEditing(false);
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
              }}
            />
            <EmojiPicker input={input} onChange={setDraft} />
            </div>
            <div className={`flex -space-x-2 ${mine ? "justify-end rtl:justify-start" : ""}`}>
              <button type="button" className={smallIconButton} disabled={pending || isBlank(draft)} aria-label={t("save")} data-tooltip={t("save")} onClick={save}>
                <Icon e="✅" />
              </button>
              <button type="button" className={smallIconButton} disabled={pending} aria-label={c("cancel")} data-tooltip={c("cancel")} onClick={() => onEditing(false)}>
                <Icon e="✖️" />
              </button>
            </div>
          </div>
        ) : (
          <div className={`slip w-fit max-w-full px-3 py-2 text-base leading-6 ${mine ? "slip-mine ms-auto rtl:ms-0" : ""}`}>
            <Body text={comment.body} />
          </div>
        )}
        <div className={`flex min-h-6 items-center gap-1 ${mine ? "flex-row-reverse rtl:flex-row" : ""}`}>
          <p className={`min-w-0 text-[11px] leading-4 break-words`}>
            <span className="font-medium"><Rich text={mine ? t("you") : comment.author_name} /></span>
            <time className="note-muted ms-2" dateTime={comment.created_at} suppressHydrationWarning>{when(comment.created_at, tag)}</time>
            {comment.edited_at && <span className="note-muted ms-1">{t("edited")}</span>}
          </p>
          {mode === "view" && (mine || owner) && (
            // With a mouse they wait until you reach for the comment. A touch screen has no hover, so there they stay.
            <span data-testid="comment-actions" className="-my-1.5 flex -space-x-2 motion-safe:transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-within:opacity-100">
              {mine && (
                <button type="button" className={smallIconButton} aria-label={t("editComment")} data-tooltip={t("edit")} onClick={() => { setDraft(comment.body); action.clearError(); onEditing(true); }}>
                  <Icon e="✏️" />
                </button>
              )}
              <button type="button" className={smallIconButton} aria-label={t("deleteComment")} data-tooltip={t("delete")} onClick={() => { action.clearError(); setDeleting(true); }}>
                <Icon e="🗑️" />
              </button>
            </span>
          )}
          {mode === "delete" && (
            <span className="-my-1.5 flex items-center -space-x-2">
              <span className="pe-3 text-xs">{t("deleteAsk")}</span>
              <button type="button" className={smallIconButton} disabled={deletePending} aria-label={c("confirm")} data-tooltip={t("yesDelete")} onClick={() => action.run({
                key: `delete:${comment.id}`,
                label: t("deleteComment"),
                path: `/api/form-saves/comments/${comment.id}/delete`,
                repeatable: true,
                rejected: c("tryAgain"),
                onSuccess: () => setDeleting(false),
              })}>
                <Icon e="✅" />
              </button>
              <button type="button" className={smallIconButton} disabled={pending} aria-label={c("cancel")} data-tooltip={c("cancel")} onClick={() => setDeleting(false)}>
                <Icon e="✖️" />
              </button>
            </span>
          )}
        </div>
        {action.error && <p role="alert" className="mt-1 text-xs text-danger">{action.error}</p>}
      </div>
    </li>
  );
}

function Composer({ todoId, hidden, onPosted }: { todoId: string; hidden: boolean; onPosted: () => void }) {
  const t = useTranslations("timeline");
  const operationsText = useTranslations("formOperations");
  const operations = useOperations();
  const [text, setText] = useState("");
  // What the composer writes: a comment, or a card inside this one, a todo or a note.
  const [adding, setAdding] = useState<Kind | null>(null);
  const subtask = adding !== null;
  const [attaching, setAttaching] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const lifetime = useRef(0);
  useLayoutEffect(() => {
    lifetime.current++;
    const deactivate = () => { lifetime.current++; };
    window.addEventListener(RESET_TODO, deactivate);
    return () => { deactivate(); window.removeEventListener(RESET_TODO, deactivate); };
  }, []);
  const composer = useTodoComposerSave({
    todoId,
    captureActive: () => {
      const current = lifetime.current;
      return () => lifetime.current === current;
    },
    onSaved: (mode) => { setText(""); if (mode === "comment") onPosted(); },
  });
  const pending = composer.pending;
  const attachmentPending = operations.some((operation) => operation.scope === `todo:${todoId}:attachment`
    && (operation.status === "pending" || operation.status === "unknown"));
  useUnsaved(() => !pending && !isBlank(text));
  const send = () => { if (!pending && !isBlank(text)) composer.send(text, adding ?? "comment"); };

  const change = (value: string) => {
    setText(value);
    composer.clearError();
  };

  const toggles = (
    <>
        <button type="button" disabled={pending || attachmentPending} className={`${iconButton} ${adding === "todo" ? "before:bg-foreground/10" : "opacity-80"}`} aria-label={t("subtask")} aria-pressed={adding === "todo"} data-tooltip={adding === "todo" ? t("writeInstead") : t("addSubtaskTip")} onClick={() => { setAdding(adding === "todo" ? null : "todo"); setAttaching(false); composer.clearError(); input.current?.focus(); }}>
          <Icon e="☑️" />
        </button>
        <button type="button" disabled={pending || attachmentPending} className={`${iconButton} -ms-4 ${adding === "note" ? "before:bg-foreground/10" : "opacity-80"}`} aria-label={t("subnote")} aria-pressed={adding === "note"} data-tooltip={adding === "note" ? t("writeInstead") : t("addSubnoteTip")} data-testid="add-subnote" onClick={() => { setAdding(adding === "note" ? null : "note"); setAttaching(false); composer.clearError(); input.current?.focus(); }}>
          <Icon e="📝" className="text-[15px]" />
        </button>
        <button type="button" disabled={pending || attachmentPending} className={`${iconButton} -ms-4 ${attaching ? "before:bg-foreground/10" : "opacity-80"}`} aria-label={t("attach")} aria-expanded={attaching} data-tooltip={t("attachTip")} onClick={() => { setAttaching(!attaching); setAdding(null); composer.clearError(); }}>
          <Icon e="📎" className="text-[15px]" />
        </button>
    </>
  );
  const sendIcon = (
          <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.5 3.8 3.6 10.3l6.6 3 3.1 6.9 7.2-16.4ZM10.4 13.2l4.3-4" />
          </svg>
  );

  // Hidden rather than unmounted, so a half-written comment is still here after editing another.
  return (
    <div className="mt-4" hidden={hidden}>
      {attaching ? (
        <AttachBox todoId={todoId} onDone={() => setAttaching(false)} toggles={toggles} field={field.replace("field-sizing-content", "min-w-0")} sendIcon={sendIcon} />
      ) : (
      <div className="flex flex-wrap items-end gap-1 sm:flex-nowrap">
        {toggles}
        <textarea
          ref={input}
          rows={1}
          data-composer
          dir="auto"
          aria-label={adding === "note" ? t("newSubnote") : subtask ? t("newSubtask") : t("writeComment")}
          placeholder={adding === "note" ? t("nameNotePlaceholder") : subtask ? t("namePlaceholder") : t("writePlaceholder")}
          className={`${field} max-sm:order-first`}
          value={text}
          readOnly={pending}
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            // A title is one line, so Enter adds it.
            if (e.key === "Enter" && (subtask || e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
        />
        <fieldset disabled={pending} className="contents"><EmojiPicker input={input} onChange={change} /></fieldset>
        <button type="button" className={`${iconButton} -ms-4`} aria-label={adding === "note" ? t("addSubnote") : subtask ? t("addSubtask") : t("send")} data-tooltip={adding === "note" ? t("addSubnote") : subtask ? t("addSubtask") : t("send")} disabled={pending || isBlank(text)} onClick={send}>
          {sendIcon}
        </button>
      </div>
      )}
      {pending && <p role="status" className="mt-1 text-xs">{operationsText(composer.uncertain ? "unknown" : "pending")}</p>}
      {composer.error && <p role="alert" className="mt-1 text-xs text-danger">{composer.error}</p>}
    </div>
  );
}

/** While the todo is on screen in a visible tab, its comment notification counts as read. */
function useMarkRead(todoId: string, latestComment: number) {
  const locale = useLocale();
  useEffect(() => {
    let cancelled = false;
    const read = () => {
      if (document.visibilityState !== "visible") return;
      void createClient().auth.getSession().then(({ data }) => {
        const token = data.session?.access_token;
        if (!cancelled && token) void postTrackedSave(`/api/form-saves/todos/${todoId}/comments/read`, token, locale, new FormData()).catch(() => {});
      });
    };
    read();
    document.addEventListener("visibilitychange", read);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", read);
    };
  }, [todoId, latestComment, locale]);
}

/** What has happened on the todo and what people said about it, oldest first. */
export function Timeline({
  todoId,
  activity,
  invitees,
  comments,
  userId,
  owner,
  avatars,
  children,
}: {
  todoId: string;
  activity: ActivityRow[];
  invitees: ActivityInvitee[];
  comments: CommentRow[];
  userId: string;
  owner: boolean;
  avatars: Profiles;
  children: React.ReactNode;
}) {
  const t = useTranslations("timeline");
  const [shown, setShown] = useState(FIRST);
  const [editing, setEditing] = useState<number | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const [only, setOnly] = useState(false);
  const all = timeline(activity, comments);
  const said = all.filter((i) => i.type === "comment");
  // Worth offering only when there is both talk and other activity to hide.
  const mixed = said.length > 0 && said.length < all.length;
  const items = only && mixed ? said : all;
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
      <Event key={item.key} row={item.event} userId={userId} avatar={(item.event.actor_id && avatars.get(item.event.actor_id)?.avatar) || null} subjectAvatar={(item.event.subject_id && avatars.get(item.event.subject_id)?.avatar) || null} invitee={["invited", "withdrew", "declined"].includes(item.event.kind) ? invitees.find((person) => person.invite_id === item.event.invite_id) : undefined} />
    ) : (
      <Comment key={item.key} comment={item.comment} userId={userId} owner={owner} avatar={(item.comment.author_id && avatars.get(item.comment.author_id)?.avatar) || null} editing={editing === item.comment.id} onEditing={(on) => setEditing(on ? item.comment.id : null)} />
    );

  return (
    <section data-testid="activity" data-dim-on-fetch aria-label={t("activity")} className="rounded-xl bg-foreground/5 p-4 text-sm">
      {children}
      {mixed && (
        <div role="group" aria-label={t("show")} className="-mt-2 mb-1 flex justify-end">
          {([[false, "✨", t("allActivity")], [true, "💬", t("commentsOnly")]] as const).map(([value, icon, label]) => (
            <button key={label} type="button" className={`${smallIconButton} max-sm:!size-11 max-sm:before:!inset-1.5 ${only === value ? "before:bg-foreground/10" : "opacity-50"}`} aria-label={label} aria-pressed={only === value} data-tooltip={label} onClick={() => setOnly(value)}>
              {value ? <Icon e={icon} className="text-base" /> : (
                <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3.500 12a8.500 8.500 0 1 1 2.500 6M3.500 12 1.800 9.800M3.500 12l2.400-1.500M12 7.500V12l3 2" /></svg>
              )}
            </button>
          ))}
        </div>
      )}
      {items.length > FIRST && (
        <div className="mb-1 flex justify-center gap-4">
          {older > 0 && (
            <button type="button" className="note-muted min-h-8 px-1 text-xs underline-offset-2 hover:underline" onClick={() => setShown(shown + older)}>
              {t("showOlder", { count: older })}
            </button>
          )}
          {shown > FIRST && (
            <button type="button" className="note-muted min-h-8 px-1 text-xs underline-offset-2 hover:underline" onClick={() => setShown(FIRST)}>
              {t("showLess")}
            </button>
          )}
        </div>
      )}
      {items.length === 0 ? (
        <p className="note-muted">{t("none")}</p>
      ) : (
        <ol ref={list} className="flex flex-col gap-3">
          {items.slice(-shown).map(entry)}
        </ol>
      )}
      <Composer todoId={todoId} hidden={items.slice(-shown).some((i) => i.type === "comment" && i.comment.id === editing)} onPosted={() => (scrollWhenItLands.current = latestComment)} />
    </section>
  );
}
