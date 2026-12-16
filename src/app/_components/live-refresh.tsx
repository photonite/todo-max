"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

/** Re-renders the list from the server when a todo or share the user can see changes. */
export function LiveRefresh() {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 150);
    };

    const channel = supabase
      .channel("todo-list")
      .on("postgres_changes", { event: "*", schema: "public", table: "todos" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "todo_members" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "todo_invites" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "todo_activity" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "todo_entries" }, refresh);
    // Realtime applies RLS with the user's token, so set it before subscribing.
    void supabase.realtime.setAuth().then(() => {
      if (cancelled) return;
      channel.subscribe((status) => {
        // Catch anything that changed between the server render and the subscription.
        if (status === "SUBSCRIBED") refresh();
      });
    });
    window.addEventListener("focus", refresh);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      void supabase.removeChannel(channel);
    };
  }, [router]);

  return null;
}
