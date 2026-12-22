"use client";

import { LinkPending } from "./fetch-activity";
import { iconButton, secondary, smallIconButton } from "./buttons";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { intlTag } from "@/i18n/translate";
import { directionOf } from "@/i18n/locales";
import { postTrackedSave } from "@/lib/form-operations/client-request";
import { catchUp } from "./live-refresh";
import { createClient } from "@/lib/supabase/client";
import { describeNotification, type Notification } from "@/lib/notifications/copy";
import { Icon } from "./icon";
import { Avatar } from "./avatar";
import { Rich } from "./rich";
import { ago, groupByDay } from "@/lib/notifications/group";
import { useTrackedAction } from "./use-tracked-action";

function Body({ notification: n, unread, action }: { notification: Notification; unread: boolean; action?: React.ReactNode }) {
  const t = useTranslations("notifications");
  const tag = intlTag(useLocale());
  // The todo's title is set in the same hand as on its note.
  const locale = useLocale();
  // Names and titles are written in any script: isolated, they cannot pull the words around them out of order.
  const own = (text: string) => (locale === "en" ? text : `\u2068${text}\u2069`);
  const sentence = describeNotification({ ...n, actor_name: own(n.actor_name), actor_names: n.actor_names?.map(own), todo_title: own(n.todo_title) }, t);
  const title = own(n.todo_title);
  // The quotes go with the title, which is set in the same hand as on its note.
  const quoted = [`“${title}”`, `«${title}»`, title].find((q) => sentence.includes(q)) ?? title;
  const at = sentence.lastIndexOf(quoted);
  const now = new Date();
  return (
    <span dir={directionOf(locale)} className="flex items-start gap-2.5">
      <Avatar name={n.actor_name} url={n.avatar ?? null} size={30} />
      <span className="min-w-0 flex-1">
        <span className="block break-words leading-5">
          {at < 0 ? <Rich text={sentence} /> : <><Rich text={sentence.slice(0, at)} /><span className="font-hand text-base"><Rich text={quoted} /></span><Rich text={sentence.slice(at + quoted.length)} /></>}
        </span>
        {n.preview && <span dir="auto" data-testid="notification-preview" className="mt-0.5 block truncate text-xs note-muted"><Rich text={n.preview} /></span>}
        {action && <span className="mt-2 flex flex-wrap gap-2">{action}</span>}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
        <time className="text-[11px] leading-4 note-muted" dateTime={n.created_at} data-tooltip={now && new Date(n.created_at).toLocaleString(tag)}>{ago(n.created_at, now, t)}</time>
        {unread && <span data-testid="notification-dot" className="size-2 rounded-full bg-red-600"><span className="sr-only">{t("new")}</span></span>}
      </span>
    </span>
  );
}

export function InvitationActions({ kind, pending, onRespond }: {
  kind: "board" | "todo";
  pending: boolean;
  onRespond: (accept: boolean) => void;
}) {
  const t = useTranslations("notifications");
  const c = useTranslations("common");
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <>
        <span className="w-full text-xs">{t("declineTodoConfirm")}</span>
        <button type="button" disabled={pending} className={`${secondary} text-danger`} onClick={() => onRespond(false)}>{t("confirmDecline")}</button>
        <button type="button" disabled={pending} className={secondary} onClick={() => setConfirming(false)}>{c("cancel")}</button>
      </>
    );
  }
  return (
    <>
      {/* A thumb up and a thumb down, tinted green and pink: the words are the name and the tooltip. */}
      <button type="button" data-testid="notification-join" disabled={pending} aria-label={t(kind === "board" ? "joinBoard" : "acceptTodo")} data-tooltip={t(kind === "board" ? "joinBoard" : "acceptTodo")}
        className={`${iconButton} !rounded-full bg-[var(--note-green)] hover:brightness-95`} onClick={() => onRespond(true)}>
        <Icon e="👍" className="size-8" />
      </button>
      <button type="button" data-testid="notification-decline" disabled={pending} aria-label={t("decline")} data-tooltip={t("decline")}
        className={`${iconButton} !rounded-full bg-[var(--note-pink)] hover:brightness-95`} onClick={() => kind === "todo" ? setConfirming(true) : onRespond(false)}>
        <Icon e="👎" className="size-8" />
      </button>
    </>
  );
}

export function NotificationsBell({
  userId,
  unread,
  notifications,
}: {
  userId: string;
  unread: number;
  notifications: Notification[];
}) {
  const t = useTranslations("notifications");
  const c = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuOpen = useRef(false);
  const [toast, setToast] = useState<Notification | null>(null);
  const [error, setError] = useState(false);
  const tracked = useTrackedAction("invitation-response", () => menuOpen.current);
  // What was unread when the menu was opened stays highlighted until it is closed.
  const [highlighted, setHighlighted] = useState<ReadonlySet<number>>(new Set());
  // Clear the badge immediately on open; re-syncs if new notifications arrive from the server.
  const [cleared, setCleared] = useState(false);
  const [seenUnread, setSeenUnread] = useState(unread);
  if (seenUnread !== unread) {
    setSeenUnread(unread);
    if (unread === 0 || unread > seenUnread) setCleared(false);
  }
  const shownUnread = cleared ? 0 : unread;

  // Opening the menu reads everything, including what arrives while it is open.
  useEffect(() => {
    if (!open || unread === 0) return;
    let cancelled = false;
    let confirmed = false;
    void createClient().auth.getSession().then(async ({ data }) => {
      const token = data.session?.access_token;
      if (cancelled) return;
      if (!token) {
        setCleared(false);
        setError(true);
        return;
      }
      try {
        const res = await postTrackedSave("/api/form-saves/notifications/read-all", token, locale, new FormData());
        if (res.ok) {
          confirmed = true;
          router.refresh();
        }
        if (!cancelled) {
          setError(!res.ok);
          if (!res.ok) setCleared(false);
        }
      } catch {
        if (!cancelled) {
          setCleared(false);
          setError(true);
        }
      }
    });
    return () => {
      cancelled = true;
      if (!confirmed) setCleared(false);
    };
  }, [open, unread, locale, router]);

  // How many comments each grouped notification covered when last seen, to tell "one more" from any other update.
  const counts = useRef(new Map<number, number>());
  useEffect(() => {
    // Only for rows not seen yet: a refresh can bring the new count before Realtime does, and that must still toast.
    for (const n of notifications) if (!counts.current.has(n.id)) counts.current.set(n.id, n.comment_count);
  }, [notifications]);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    const channel = supabase.channel(`notifications-${crypto.randomUUID()}`).on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
      (payload) => {
        const n = payload.new as Notification;
        counts.current.set(n.id, n.comment_count);
        setToast(n);
        router.refresh();
      },
    ).on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
      (payload) => {
        const n = payload.new as Notification;
        if (n.kind !== "commented") return;
        if (!n.read_at && n.comment_count > (counts.current.get(n.id) ?? 0)) setToast(n);
        counts.current.set(n.id, n.comment_count);
        router.refresh();
      },
    );
    void supabase.realtime.setAuth().then(() => {
      if (cancelled) return;
      channel.subscribe((status) => {
        if (status === "SUBSCRIBED") catchUp("bell", router);
      });
    });
    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [router, userId]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const menu = useRef<HTMLDivElement>(null);
  function onToggle(e: React.ToggleEvent<HTMLDivElement>) {
    const opening = e.newState === "open";
    menuOpen.current = opening;
    if (opening) {
      setHighlighted(new Set(notifications.filter((n) => !n.read_at).map((n) => n.id)));
      if (unread > 0) setCleared(true);
    }
    setOpen(opening);
  }
  const groups = open ? groupByDay(notifications, new Date()) : null;

  function respond(kind: "board" | "todo", inviteId: string, accept: boolean) {
    tracked.clearError();
    tracked.run({
      key: `respond:${inviteId}`,
      label: accept ? c("confirm") : c("cancel"),
      path: `/api/form-saves/invitations/${kind}/${inviteId}/${accept ? "accept" : "decline"}`,
      rejected: c("tryAgain"),
      refresh: false,
      onSuccess: (value) => {
        if (value && typeof value === "object" && "destination" in value && typeof value.destination === "string") {
          router.push(value.destination);
        } else {
          router.refresh();
        }
      },
    });
  }

  return (
    <>
      <button
        type="button"
        popoverTarget="notifications-menu"
        aria-expanded={open}
        aria-label={shownUnread ? t("bellUnread", { count: shownUnread }) : t("bell")}
        data-tooltip={t("bell")}
        className={`${iconButton} relative`}
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {shownUnread > 0 && (
          <span data-testid="unread" className="absolute -top-0.5 -end-0.5 min-w-5 rounded-full bg-red-600 px-1 text-center text-xs font-medium text-white">
            {shownUnread}
          </span>
        )}
      </button>

      <div ref={menu} id="notifications-menu" popover="auto" onToggle={onToggle} className="note paper menu w-[min(26rem,calc(100vw-1.5rem))] p-2 text-sm">
        {groups && (
          <>
            <p className="sr-only">{t("bell")}</p>
            {(error || tracked.error) && <p role="alert" className="px-2 py-1 text-danger">{tracked.error || c("tryAgain")}</p>}
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center gap-1 px-2 py-6 text-center">
                <Icon e="🔕" className="text-3xl" />
                <p className="font-hand text-lg">{t("quiet")}</p>
                <p className="text-xs">{t("quietHint")}</p>
              </div>
            ) : (
              <div className="max-h-[min(26rem,65dvh)] overflow-y-auto overflow-x-hidden overscroll-contain">
                {([["today", groups.today], ["earlier", groups.earlier]] as const).map(([name, list]) => list.length > 0 && (
                  <section key={name} aria-label={t(name)}>
                    <h3 className="px-2 pt-2 pb-1 font-hand text-base note-muted">{t(name)}</h3>
                    <ul>
                      {list.map((n) => {
                        const unread = !n.read_at || highlighted.has(n.id);
                        const pending = (n.kind === "board_invited" && !!n.invite_id) || (n.kind === "todo_invited" && !!n.todo_invite_id);
                        return (
                          <li key={n.id} data-testid="notification" className={`rounded-lg p-2 ${unread ? "bg-foreground/[0.06]" : ""}`}>
                            {(n.todo_id || n.board_id) && !n.invite_id && !n.todo_invite_id ? (
                              <Link href={n.todo_id ? `/t/${n.todo_id}` : `/b/${n.board_id}`} scroll={false} onClick={() => menu.current?.hidePopover()} className="-m-2 block min-h-11 rounded-lg p-2 hover:bg-foreground/[0.06]">
                                <LinkPending />
                                <Body notification={n} unread={unread} />
                              </Link>
                            ) : (
                              <Body notification={n} unread={unread} action={pending ? (
                                <InvitationActions kind={n.kind === "board_invited" ? "board" : "todo"} pending={n.invite_id ? tracked.pending(`respond:${n.invite_id}`) : n.todo_invite_id ? tracked.pending(`respond:${n.todo_invite_id}`) : false}
                                  onRespond={(accept) => respond(n.kind === "board_invited" ? "board" : "todo", (n.kind === "board_invited" ? n.invite_id : n.todo_invite_id)!, accept)} />
                              ) : undefined} />
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {toast && (
        <div role="status" data-testid="toast" className="fixed end-4 bottom-24 z-40 flex max-w-xs items-start gap-3 rounded-xl bg-foreground px-4 py-3 text-sm text-background shadow-lg">
          <span className="break-words"><Rich text={describeNotification(toast, t)} /></span>
          <button type="button" onClick={() => setToast(null)} aria-label={t("dismiss")} data-tooltip={t("dismiss")} className={`${smallIconButton} -m-2`}>✕</button>
        </div>
      )}
    </>
  );
}
