import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { orderTodos, splitDone } from "@/lib/todos/order";
import { TODO_COLUMNS } from "@/lib/todos/query";
import { toTodo, type TodoRow } from "@/lib/todos/view";
import type { Notification } from "@/lib/notifications/copy";
import { AccountMenu } from "../_components/account-menu";
import { AppFrame } from "../_components/app-frame";
import { LiveRefresh } from "../_components/live-refresh";
import { NewTodo } from "../_components/new-todo";
import { NotificationsBell } from "../_components/notifications-bell";
import { TodoListRow } from "../_components/todo-row";

async function TodoList() {
  const { supabase, user } = await requireUser();
  // RLS limits every query: todos owned or joined, and profiles of connected people.
  const [{ data, error }, profiles, notifications, unread] = await Promise.all([
    supabase.from("todos").select(TODO_COLUMNS),
    supabase.from("profiles").select("id, display_name"),
    supabase
      .from("notifications")
      .select("id, kind, todo_id, actor_name, todo_title, created_at, read_at")
      .order("id", { ascending: false })
      .limit(30),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
  ]);
  if (error || profiles.error || notifications.error || unread.error) throw new Error("Couldn't load your todos.");

  const names = new Map(profiles.data.map((p) => [p.id as string, p.display_name as string]));
  const { active, done } = splitDone(orderTodos((data as TodoRow[]).map((row) => toTodo(row, user.id, names))));

  return (
    <>
      <LiveRefresh />
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">todo-max</h1>
        <div className="flex items-center gap-1">
          <NotificationsBell userId={user.id} unread={unread.count ?? 0} notifications={notifications.data as Notification[]} />
          <AccountMenu email={user.email ?? ""} />
        </div>
      </header>
      {active.length + done.length === 0 ? (
        <p className="py-8 text-center opacity-70">No todos yet. Add your first one with the + button.</p>
      ) : (
        <>
          {active.length > 0 && (
            <ul className="flex flex-col gap-2">
              {active.map((todo) => <TodoListRow key={todo.id} todo={todo} userId={user.id} />)}
            </ul>
          )}
          {done.length > 0 && (
            <details data-testid="done-section">
              <summary className="flex min-h-11 cursor-pointer items-center text-sm opacity-70">Done ({done.length})</summary>
              <ul className="flex flex-col gap-2">
                {done.map((todo) => <TodoListRow key={todo.id} todo={todo} userId={user.id} />)}
              </ul>
            </details>
          )}
        </>
      )}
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
