"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "../../../lib/supabase/client";

let pending: ReturnType<typeof setTimeout> | undefined;

/** Asks for one refresh from the server. Callers close together (the list and the bell both catch up when they connect) share it. */
export function refreshSoon(router: { refresh: () => void }) {
  clearTimeout(pending);
  pending = setTimeout(() => router.refresh(), 150);
}

const caught = new Set<string>();

/**
 * What a source (the list, the bell) may have missed between the server render and its subscription, asked for once per page load.
 * Opening another board remounts the sources, but the board was just fetched, so there is nothing to catch up on and no late
 * re-render to show as a flicker after the board changes.
 */
export function catchUp(source: string, router: { refresh: () => void }) {
  if (caught.has(source)) return;
  caught.add(source);
  refreshSoon(router);
}

/** Re-renders the list from the server when a todo or share the user can see changes. */
export function LiveRefresh() {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    const refresh = () => refreshSoon(router);

    const channel = supabase
      .channel(`todo-list-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "todos" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "todo_members" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "todo_invites" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "board_access_events" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "todo_activity" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "todo_entries" }, refresh);
    // Realtime applies RLS with the user's token, so set it before subscribing.
    void supabase.realtime.setAuth().then(() => {
      if (cancelled) return;
      channel.subscribe((status) => {
        // Catch anything that changed between the server render and the subscription.
        if (status === "SUBSCRIBED") catchUp("list", router);
      });
    });
    // Coming back to the tab, not the window being focused: clicking into the page from the developer tools is not coming back.
    const visible = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", visible);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", visible);
      void supabase.removeChannel(channel);
    };
  }, [router]);

  return null;
}
