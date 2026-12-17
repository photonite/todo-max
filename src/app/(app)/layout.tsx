import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { orderTodos, splitDone } from "@/lib/todos/order";
import { TODO_COLUMNS } from "@/lib/todos/query";
import { toProfiles, toTodos, type OverviewRow, type TodoRow } from "@/lib/todos/view";
import type { Notification } from "@/lib/notifications/copy";
import { AccountMenu } from "../_components/account-menu";
import { AppFrame } from "../_components/app-frame";
import { Bricks } from "../_components/bricks";
import { Filters, NoMatch } from "../_components/filters";
import { Footer } from "../_components/footer";
import { factsOf } from "@/lib/todos/filters";
import { LiveRefresh } from "../_components/live-refresh";
import { NewTodo } from "../_components/new-todo";
import { NotificationsBell } from "../_components/notifications-bell";
import { TodoNote } from "../_components/todo-row";

async function TodoList() {
  const { supabase, user } = await requireUser();
  // RLS limits every query: todos owned or joined, and profiles of connected people.
  const [{ data, error }, overview, comments, profiles, notifications, unread] = await Promise.all([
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
  ]);
  if (error || overview.error || comments.error || profiles.error || notifications.error || unread.error) throw new Error("Couldn't load your todos.");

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
  const { active, done } = splitDone(orderTodos(todos.filter((t) => !t.parentId || t.pinned)));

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
      <header className="board sticky top-0 z-20 -mx-4 -mt-3 -mb-3 flex items-center gap-2 px-4 py-3 sm:gap-3">
        <h1 className="font-hand text-3xl font-bold">todo-max</h1>
        <NewTodo />
        <div className="ml-auto flex items-center gap-1">
          <Filters {...filters} />
          <NotificationsBell userId={user.id} unread={unread.count ?? 0} notifications={notices} />
          <AccountMenu name={me?.name ?? user.email ?? "?"} email={user.email ?? ""} avatar={me?.avatar ?? null} />
        </div>
      </header>
      {active.length + done.length === 0 ? (
        <div data-color="yellow" className="note mx-auto mt-10 flex w-56 -rotate-2 flex-col gap-2 p-6 text-center">
          <p className="font-hand text-2xl">No todos yet</p>
          <p className="text-sm">Tear your first one off the pad at the top.</p>
        </div>
      ) : (
        <>
          {active.length === 0 && (
            <div data-testid="all-done" data-color="green" className="note mx-auto mt-10 flex w-56 rotate-2 flex-col gap-2 p-6 text-center">
              <p className="font-hand text-2xl">All done</p>
              <p className="text-sm">Nothing left on the board.</p>
            </div>
          )}
          {/* Done notes are here too, hidden until the done filter is on. */}
          <Bricks>
            {notes.map((todo) => <TodoNote key={todo.id} todo={todo} subtasks={under(todo.id)} comments={commentCounts.get(todo.id) ?? 0} parentTitle={todos.find((t) => t.id === todo.parentId)?.title} userId={user.id} />)}
          </Bricks>
        </>
      )}
      <NoMatch {...filters} />
      <Footer />
    </>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  // The frame reads the URL to know whether a todo is open, which is only known at request time.
  return (
    <Suspense>
      <AppFrame
        list={
          <Suspense fallback={<p className="opacity-70">Loading...</p>}>
            <TodoList />
          </Suspense>
        }
      >
        {children}
      </AppFrame>
    </Suspense>
  );
}
