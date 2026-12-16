"use client";

import { iconButton, smallIconButton } from "./buttons";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { markAllNotificationsRead } from "../actions";
import { createClient } from "@/lib/supabase/client";
import { describeNotification, type Notification } from "@/lib/notifications/copy";
import { Icon } from "./icon";

function Body({ notification: n }: { notification: Notification }) {
  return (
    <>
      <span className="block break-words">{describeNotification(n)}</span>
      <time className="mt-1 block text-xs opacity-70" dateTime={n.created_at} suppressHydrationWarning>
        {new Date(n.created_at).toLocaleString()}
      </time>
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
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<Notification | null>(null);
  const [error, setError] = useState(false);
  // What was unread when the menu was opened stays highlighted until it is closed.
  const [highlighted, setHighlighted] = useState<ReadonlySet<number>>(new Set());
  const [, startTransition] = useTransition();

  // Opening the menu reads everything, including what arrives while it is open.
  useEffect(() => {
    if (!open || unread === 0) return;
    startTransition(async () => {
      try {
        await markAllNotificationsRead();
        setError(false);
      } catch (e) {
        if (e && typeof e === "object" && "digest" in e && String(e.digest).startsWith("NEXT_REDIRECT")) throw e;
        setError(true);
      }
    });
  }, [open, unread]);

  // How many comments each grouped notification covered when last seen, to tell "one more" from any other update.
  const counts = useRef(new Map<number, number>());
  useEffect(() => {
    // Only for rows not seen yet: a refresh can bring the new count before Realtime does, and that must still toast.
    for (const n of notifications) if (!counts.current.has(n.id)) counts.current.set(n.id, n.comment_count);
  }, [notifications]);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    const channel = supabase.channel("notifications").on(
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
        if (status === "SUBSCRIBED") router.refresh();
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

  function toggle() {
    if (!open) setHighlighted(new Set(notifications.filter((n) => !n.read_at).map((n) => n.id)));
    setOpen(!open);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        data-tooltip="Notifications"
        className={`${iconButton} relative`}
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span data-testid="unread" className="absolute -top-0.5 -right-0.5 min-w-5 rounded-full bg-red-600 px-1 text-center text-xs font-medium text-white">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-10 mt-1 w-72 rounded-xl border border-foreground/15 bg-surface p-2 text-sm shadow-lg">
          <p className="px-2 py-1 font-medium">Notifications</p>
          {error && <p role="alert" className="px-2 py-1 text-danger">Something went wrong. Please try again.</p>}
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center gap-1 px-2 py-6 text-center">
              <Icon e="🔕" className="text-3xl" />
              <p className="font-hand text-lg">All quiet</p>
              <p className="text-xs">When someone joins or finishes something, it shows up here.</p>
            </div>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {notifications.map((n) => (
                <li key={n.id} data-testid="notification" className={`rounded-lg px-2 py-2 ${n.read_at && !highlighted.has(n.id) ? "" : "bg-foreground/10"}`}>
                  {n.todo_id ? (
                    <Link href={`/t/${n.todo_id}`} scroll={false} onClick={() => setOpen(false)} className="-m-2 block min-h-11 rounded-lg p-2 hover:bg-foreground/5">
                      <Body notification={n} />
                    </Link>
                  ) : (
                    <Body notification={n} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {toast && (
        <div role="status" data-testid="toast" className="fixed right-4 bottom-24 z-40 flex max-w-xs items-start gap-3 rounded-xl bg-foreground px-4 py-3 text-sm text-background shadow-lg">
          <span className="break-words">{describeNotification(toast)}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" data-tooltip="Dismiss" className={`${smallIconButton} -m-2`}>✕</button>
        </div>
      )}
    </div>
  );
}
