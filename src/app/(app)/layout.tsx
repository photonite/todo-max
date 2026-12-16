import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { orderTodos, splitDone } from "@/lib/todos/order";
import { TODO_COLUMNS } from "@/lib/todos/query";
import { toProfiles, toTodos, type OverviewRow, type TodoRow } from "@/lib/todos/view";
import type { Notification } from "@/lib/notifications/copy";
import { AccountMenu } from "../_components/account-menu";
import { AppFrame } from "../_components/app-frame";
import { Footer } from "../_components/footer";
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

  const people = toProfiles(profiles.data);
  const me = people.get(user.id);
  const todos = toTodos(data as TodoRow[], overview.data as OverviewRow[], user.id, people);
  // A subtask is shown inside its parent. It gets a note of its own if pinned, or if the parent is not the viewer's to see.
  const commentCounts = new Map<string, number>();
  for (const c of comments.data ?? []) commentCounts.set(c.todo_id, (commentCounts.get(c.todo_id) ?? 0) + 1);
  const oldestFirst = [...todos].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  const under = (id: string) => oldestFirst.filter((t) => t.parentId === id);
  const { active, done } = splitDone(orderTodos(todos.filter((t) => !t.parentId || t.pinned)));

  return (
    <>
      <LiveRefresh />
      <header className="flex items-center justify-between gap-3">
        <h1 className="font-hand text-3xl font-bold">todo-max</h1>
        <div className="flex items-center gap-1">
          <NotificationsBell userId={user.id} unread={unread.count ?? 0} notifications={notifications.data as Notification[]} />
          <AccountMenu name={me?.name ?? user.email ?? "?"} email={user.email ?? ""} avatar={me?.avatar ?? null} />
        </div>
      </header>
      {active.length + done.length === 0 ? (
        <div data-color="yellow" className="note mx-auto mt-10 flex w-56 -rotate-2 flex-col gap-2 p-6 text-center">
          <p className="font-hand text-2xl">No todos yet</p>
          <p className="text-sm">Stick your first one up with the + button.</p>
        </div>
      ) : (
        <>
          {active.length > 0 ? (
            <ul className="grid grid-cols-2 gap-x-3 gap-y-5 pt-2 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
              {active.map((todo) => <TodoNote key={todo.id} todo={todo} subtasks={under(todo.id)} comments={commentCounts.get(todo.id) ?? 0} parentTitle={todos.find((t) => t.id === todo.parentId)?.title} userId={user.id} />)}
            </ul>
          ) : (
            <div data-testid="all-done" data-color="green" className="note mx-auto mt-10 flex w-56 rotate-2 flex-col gap-2 p-6 text-center">
              <p className="font-hand text-2xl">All done</p>
              <p className="text-sm">Nothing left on the board.</p>
            </div>
          )}
          {done.length > 0 && (
            <details data-testid="done-section">
              <summary className="flex min-h-11 cursor-pointer items-center text-sm">Done ({done.length})</summary>
              <ul className="grid grid-cols-2 gap-x-3 gap-y-5 pt-2 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
                {done.map((todo) => <TodoNote key={todo.id} todo={todo} subtasks={under(todo.id)} comments={commentCounts.get(todo.id) ?? 0} parentTitle={todos.find((t) => t.id === todo.parentId)?.title} userId={user.id} />)}
              </ul>
            </details>
          )}
        </>
      )}
      <Footer />
      <NewTodo />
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
