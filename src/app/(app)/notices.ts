import type { createClient } from "@/lib/supabase/server";
import type { Notification } from "@/lib/notifications/copy";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** The notifications as the bell shows them: with the photo of who acted, and the start of the latest comment the viewer can still read. */
export async function buildNotices(
  supabase: Supabase,
  userId: string,
  rows: Notification[],
  profiles: { display_name: string; avatar_url: string | null }[],
) {
  // Read as the viewer, so a comment that was deleted or is no longer theirs to see has no preview.
  const commented = rows.filter((n) => n.kind === "commented" && n.todo_id);
  const previews = new Map<string, string>();
  if (commented.length) {
    const latest = await supabase
      .from("todo_entries")
      .select("todo_id, body")
      .in("todo_id", [...new Set(commented.map((n) => n.todo_id!))])
      .is("deleted_at", null)
      .not("body", "is", null)
      .neq("author_id", userId)
      .order("id", { ascending: false })
      .limit(100);
    for (const e of latest.data ?? []) if (!previews.has(e.todo_id)) previews.set(e.todo_id, (e.body as string).slice(0, 140));
  }
  // A notification keeps the name of who acted. Their photo comes from the profile with that name, if it can only be one person.
  const photos = new Map<string, string | null>();
  for (const p of profiles) photos.set(p.display_name, photos.has(p.display_name) ? null : p.avatar_url);
  return rows.map((n) => ({
    ...n,
    avatar: photos.get(n.actor_name) ?? undefined,
    preview: n.kind === "commented" && n.todo_id ? previews.get(n.todo_id) : undefined,
  }));
}
