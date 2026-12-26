import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { TodoSkeleton } from "@/app/_components/card/skeleton";
import { FreshWait } from "@/app/_components/saving/fresh-wait";
import { NoCard, TodoShell } from "@/app/_components/card/todo-shell";
import { requireUser } from "@/lib/auth";
import { ACTIVITY_COLUMNS, type ActivityRow } from "@/lib/todos/activity";
import { TODO_COLUMNS } from "@/lib/todos/query";
import { COMMENT_COLUMNS, type CommentRow } from "@/lib/todos/timeline";
import { countBelow, toProfiles, toTodos, type OverviewRow, type TodoRow } from "@/lib/todos/view";
import { TodoScreen } from "@/app/_components/card/todo-screen";
import { boardOf, buildBoards, buildPlacements, buildSharedBoards, isBoardId, placesOf, UNSORTED } from "@/lib/todos/boards";
import { getTranslations } from "next-intl/server";
import { Icon } from "@/app/_components/ui/icon";

import { useTranslations } from "next-intl";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// One response for deleted, never existed and not yours, so a URL says nothing about which.
function NotAvailable() {
  const t = useTranslations("notAvailable");
  return (
    <div data-testid="not-available" className="note-lift m-auto flex w-full max-w-sm flex-col items-center gap-3 px-6 py-16 text-center lg:rounded-2xl lg:bg-surface lg:py-10">
      <NoCard />
      <Icon e="🗒️" className="text-5xl" />
      <p className="font-hand text-2xl">{t("title")}</p>
      <p className="text-sm">{t("hint")}</p>
      <Link href="/" scroll={false} className="flex min-h-11 items-center underline">{t("back")}</Link>
    </div>
  );
}

async function Detail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ board?: string; in?: string }> }) {
  const { id } = await params;
  const { board: requestedBoard, in: openedFrom } = await searchParams;
  const { supabase, user } = await requireUser();
  if (!UUID.test(id)) return <NotAvailable />;
  // A card opened as it is being saved (the page that wrote it says so in a cookie): give its save a moment to land instead of saying it is not there.
  const fresh = (await cookies()).get("fresh-card")?.value === id.toLowerCase();
  if (fresh) {
    for (let tries = 0; tries < 20; tries++) {
      const { data } = await supabase.from("todos").select("id").eq("id", id).maybeSingle();
      if (data) break;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }

  // All of them: the screen also shows the todo's subtasks, their counts and its parent's name.
  const [{ data, error }, overview, profiles, contacts, activity, invitees, comments, boardRows, placedRows, preference, sharedBoards, sharedCards, sharedSorts, memberships, deletable, focusRows] = await Promise.all([
    supabase.from("todos").select(TODO_COLUMNS),
    supabase.rpc("todo_overview"),
    supabase.from("profiles").select("id, display_name, avatar_url"),
    supabase.from("invite_contacts").select("canonical, email").order("last_invited_at", { ascending: false }),
    supabase.from("todo_activity").select(ACTIVITY_COLUMNS).eq("todo_id", id).order("id", { ascending: false }),
    supabase.rpc("get_activity_invitees", { p_todo_id: id }),
    supabase.from("todo_entries").select(COMMENT_COLUMNS).eq("todo_id", id).is("deleted_at", null),
    supabase.from("boards").select("id, name, color, sort, surface, surface_tint, is_shared, share_order, share_styling").order("position"),
    supabase.from("todo_boards").select("todo_id, board_id"),
    supabase.from("board_preferences").select("default_name, default_color, default_surface, default_surface_tint").maybeSingle(),
    supabase.rpc("get_shared_boards"),
    supabase.from("board_cards").select("board_id, todo_id, shared_pinned, shared_frame, shared_size"),
    supabase.from("board_member_sorts").select("board_id, sort"),
    supabase.from("board_members").select("board_id, role").eq("user_id", user.id).is("ended_at", null),
    supabase.rpc("get_deletable_cards"),
    supabase.from("todo_focus").select("todo_id"),
  ]);
  if (error || overview.error || profiles.error || contacts.error || activity.error || invitees.error || comments.error || boardRows.error || placedRows.error || preference.error || sharedBoards.error || sharedCards.error || sharedSorts.error || memberships.error || deletable.error || focusRows.error) throw new Error("Couldn't load this todo.");
  const defaultName = preference.data?.default_name ?? (await getTranslations("boards"))("defaultName");
  const roles = new Map((memberships.data ?? []).map((m) => [m.board_id, m.role]));
  const boards = [
    ...buildBoards(preference.data, boardRows.data ?? [], defaultName),
    ...buildSharedBoards(sharedBoards.data ?? [], sharedSorts.data ?? []).map((b) => ({ ...b, canManage: b.id !== null && roles.get(b.id) === "admin" })),
  ];
  const people = toProfiles(profiles.data);
  const todos = toTodos(data as TodoRow[], overview.data as OverviewRow[], user.id, people);
  const todo = todos.find((t) => t.id === id.toLowerCase());
  // Still being saved: the seeded screen stays, and asks again, until the save lands or fails.
  if (!todo) return fresh ? <FreshWait id={id} /> : <NotAvailable />;
  const parent = todos.find((t) => t.id === todo.parentId);
  const subtasks = todos.filter((t) => t.parentId === todo.id).sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  // Without generated types the client assumes an embed is a list; this one is to-one.
  const rows = activity.data as ActivityRow[];
  // The board it is on for this person: a subtask is on its parent's.
  const placed = buildPlacements(placedRows.data ?? [], focusRows.data ?? [], sharedCards.data ?? []);
  const byId = new Map(todos.map((t) => [t.id, t]));
  const places = placesOf(todo, byId, placed);
  // The board to go back to is the one it was opened from while it is still on it, else the first it is on, or Unsorted when it is on none.
  const origin = openedFrom === "focus" ? null : openedFrom ?? null;
  const boardId = openedFrom && places.includes(origin) ? origin : places.length ? places[0] : UNSORTED;
  const placeIds = places.filter((p) => p === null || !boards.some((b) => b.id === p && b.isShared)).map((p) => p ?? "focus");
  const sharedIds = boards.filter((b) => b.isShared && b.id && boardOf(todo, byId, new Map((sharedCards.data ?? []).filter((c) => c.board_id === b.id).map((c) => [c.todo_id, c.board_id]))) === b.id).map((b) => b.id!);
  const viewingBoard = isBoardId(requestedBoard) && sharedIds.includes(requestedBoard) ? requestedBoard : null;
  // On a shared board whose members keep these together, the pin, frame and size shown are the board's.
  const viewed = boards.find((b) => b.id === viewingBoard);
  const card = (sharedCards.data ?? []).find((c) => c.board_id === viewingBoard && c.todo_id === todo.id);
  const shown = card && viewed ? {
    ...todo,
    ...(viewed.shareOrder && { pinned: card.shared_pinned }),
    ...(viewed.shareStyling && { frame: (card.shared_frame as typeof todo.frame) ?? null, size: (card.shared_size as typeof todo.size) ?? null }),
  } : todo;
  return <TodoScreen key={id} boards={boards} boardId={boardId} placeIds={placeIds} sharedIds={sharedIds} viewingBoard={viewingBoard} deletableIds={deletable.data ?? []} todo={shown} parent={parent ? { id: parent.id, title: parent.title } : null} subtasks={subtasks} below={countBelow(todos, todo.id)} activity={rows} activityInvitees={invitees.data ?? []} comments={comments.data as CommentRow[]} avatars={people} suggestions={contacts.data} user={{ id: user.id, email: user.email ?? "" }} />;
}

export default function TodoPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ board?: string; in?: string }> }) {
  return (
    <TodoShell>
      <Suspense fallback={<TodoSkeleton />}>
        <Detail params={params} searchParams={searchParams} />
      </Suspense>
    </TodoShell>
  );
}
