import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { ViewTransition } from "react";
import { requireUser } from "@/lib/auth";
import { boardOf, isBoardId, type Board } from "@/lib/todos/boards";
import { isColor } from "@/lib/todos/notes";
import { isSort, orderTodos, splitDone } from "@/lib/todos/order";
import { TODO_COLUMNS } from "@/lib/todos/query";
import { toProfiles, toTodos, type OverviewRow, type TodoRow } from "@/lib/todos/view";
import type { Notification } from "@/lib/notifications/copy";
import { AccountMenu } from "../_components/account-menu";
import { Bricks } from "../_components/bricks";
import { Filters, NoMatch } from "../_components/filters";
import { BoardName } from "../_components/board-flags";
import { Footer } from "../_components/footer";
import { PinMode, SortMenu } from "../_components/sort-menu";
import { factsOf } from "@/lib/todos/filters";
import { LiveRefresh } from "../_components/live-refresh";
import { LocaleSync } from "../_components/locale-sync";
import { NewTodo } from "../_components/new-todo";
import { NotificationsBell } from "../_components/notifications-bell";
import { BoardBar } from "../_components/skeleton";
import { TodoNote } from "../_components/todo-row";

/** The list of notes on one board: `null` is the default board. */
export async function BoardList({ board }: { board: string | null }) {
  const t = await getTranslations("board");
  const tb = await getTranslations("boards");
  const { supabase, user } = await requireUser();
  // RLS limits every query: todos owned or joined, and profiles of connected people.
  const [{ data, error }, overview, comments, profiles, notifications, unread, spots, preference, settings, boardRows, placedRows] = await Promise.all([
    supabase.from("todos").select(TODO_COLUMNS),
    supabase.rpc("todo_overview"),
    supabase.from("todo_entries").select("todo_id").is("deleted_at", null),
    supabase.from("profiles").select("id, display_name, avatar_url"),
    supabase
      .from("notifications")
      .select("id, kind, todo_id, actor_name, todo_title, created_at, read_at, comment_count, actor_names")
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(30),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
    supabase.from("todo_positions").select("todo_id, position"),
    supabase.from("board_preferences").select("sort, drop_pins, default_name, default_color").maybeSingle(),
    supabase.from("user_settings").select("locale").maybeSingle(),
    supabase.from("boards").select("id, name, color, sort").order("position"),
    supabase.from("todo_boards").select("todo_id, board_id"),
  ]);
  if (boardRows.error || placedRows.error) throw new Error("Couldn't load your boards.");
  const boards: Board[] = [
    { id: null, name: preference.data?.default_name ?? tb("defaultName"), color: isColor(preference.data?.default_color ?? "") ? (preference.data!.default_color as Board["color"]) : "yellow", sort: isSort(preference.data?.sort) ? preference.data.sort : "newest" },
    ...(boardRows.data ?? []).map((b) => ({ id: b.id as string, name: b.name as string, color: b.color as Board["color"], sort: (isSort(b.sort) ? b.sort : "newest") as Board["sort"] })),
  ];
  const current = boards.find((b) => b.id === board);
  // An address that is not one of the person's boards goes to the default one.
  if (board !== null && (!isBoardId(board) || !current)) redirect("/");
  if (error || overview.error || comments.error || profiles.error || notifications.error || unread.error || spots.error || preference.error) throw new Error("Couldn't load your todos.");

  // Read as the viewer, so a comment that was deleted or is no longer theirs to see has no preview.
  const commented = (notifications.data as Notification[]).filter((n) => n.kind === "commented" && n.todo_id);
  const previews = new Map<string, string>();
  if (commented.length) {
    const latest = await supabase
      .from("todo_entries")
      .select("todo_id, body")
      .in("todo_id", [...new Set(commented.map((n) => n.todo_id!))])
      .is("deleted_at", null)
      .not("body", "is", null)
      .neq("author_id", user.id)
      .order("id", { ascending: false })
      .limit(100);
    for (const e of latest.data ?? []) if (!previews.has(e.todo_id)) previews.set(e.todo_id, (e.body as string).slice(0, 140));
  }
  // A notification keeps the name of who acted. Their photo comes from the profile with that name, if it can only be one person.
  const photos = new Map<string, string | null>();
  for (const p of profiles.data ?? []) photos.set(p.display_name, photos.has(p.display_name) ? null : p.avatar_url);
  const notices = (notifications.data as Notification[]).map((n) => ({
    ...n,
    avatar: photos.get(n.actor_name) ?? undefined,
    preview: n.kind === "commented" && n.todo_id ? previews.get(n.todo_id) : undefined,
  }));

  const people = toProfiles(profiles.data);
  const me = people.get(user.id);
  const todos = toTodos(data as TodoRow[], overview.data as OverviewRow[], user.id, people);
  // A subtask is shown inside its parent. It gets a note of its own if pinned, or if the parent is not the viewer's to see.
  const commentCounts = new Map<string, number>();
  for (const c of comments.data ?? []) commentCounts.set(c.todo_id, (commentCounts.get(c.todo_id) ?? 0) + 1);
  const oldestFirst = [...todos].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  const under = (id: string) => oldestFirst.filter((t) => t.parentId === id);
  const sort = current!.sort;
  const dropPins = preference.data?.drop_pins === "pin";
  const positions = new Map((spots.data ?? []).map((p) => [p.todo_id, p.position]));
  // A todo is on one board for each person, and a subtask is on its parent's.
  const byId = new Map(todos.map((t) => [t.id, t]));
  const placed = new Map((placedRows.data ?? []).map((p) => [p.todo_id as string, p.board_id as string]));
  const onBoard = todos.filter((t) => (!t.parentId || t.pinned) && boardOf(t, byId, placed) === board);
  const { active, done } = splitDone(orderTodos(onBoard, sort, positions));
  // The person's own order, shown or not, so a note dragged while sorted another way still goes into it.
  const custom = splitDone(orderTodos(onBoard, "custom", positions)).active.map((t) => t.id);

  const notes = [...active, ...done];
  const facts = notes.map((t) => factsOf(t, todos));
  const present = (list: { id: string; name: string; avatar: string | null }[]) => [...new Map(list.map((p) => [p.id, p])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const owners = present(notes.map((t) => t.owner));
  const assigneeIds = new Set(facts.flatMap((f) => f.assignees));
  const assignees = present(todos.flatMap((t) => t.assignees).filter((p) => assigneeIds.has(p.id)));
  const filters = { facts, owners, assignees };

  return (
    <>
      <LiveRefresh />
      <LocaleSync saved={settings.data?.locale ?? null} />
      <BoardBar>
        <NewTodo board={board} />
        {boards.length > 1 && <BoardName name={current!.name} color={current!.color} />}
        <div className="ms-auto flex items-center gap-1">
          <PinMode dropPins={dropPins} />
          <SortMenu sort={sort} dropPins={dropPins} board={board} />
          <Filters {...filters} />
          <NotificationsBell userId={user.id} unread={unread.count ?? 0} notifications={notices} />
          <AccountMenu first={boards.length === 1} name={me?.name ?? user.email ?? "?"} email={user.email ?? ""} avatar={me?.avatar ?? null} />
        </div>
      </BoardBar>
      {/* Opening another board crossfades the old one into the new one. */}
      <ViewTransition key={board ?? "default"} default="none" enter="board-swap" exit="board-swap">
        {active.length + done.length === 0 ? (
          <div data-color="yellow" className="note mx-auto mt-10 flex w-56 -rotate-2 flex-col gap-2 p-6 text-center">
            <p className="font-hand text-2xl">{t("empty")}</p>
            <p className="text-sm">{t("emptyHint")}</p>
          </div>
        ) : (
          <>
            {active.length === 0 && (
              <div data-testid="all-done" data-color="green" className="note mx-auto mt-10 flex w-56 rotate-2 flex-col gap-2 p-6 text-center">
                <p className="font-hand text-2xl">{t("allDone")}</p>
                <p className="text-sm">{t("allDoneHint")}</p>
              </div>
            )}
            {/* Done notes are here too, hidden until the done filter is on. */}
            <Bricks
              key={board ?? "default"}
              board={board}
              active={active.map((t) => t.id)}
              custom={custom}
              pinned={active.filter((t) => t.pinned).map((t) => t.id)}
              // A subtask is on the board only while pinned, so unpinning it takes it off.
              leaves={active.filter((t) => t.pinned && t.parentId).map((t) => t.id)}
              dropPins={dropPins}
              items={notes.map((todo) => ({ id: todo.id, title: todo.title, node: <TodoNote key={todo.id} todo={todo} subtasks={under(todo.id)} comments={commentCounts.get(todo.id) ?? 0} parentTitle={todos.find((t) => t.id === todo.parentId)?.title} userId={user.id} /> }))}
            />
          </>
        )}
      </ViewTransition>
      <NoMatch {...filters} />
      <Footer />
    </>
  );
}

