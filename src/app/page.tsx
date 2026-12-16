import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { orderTodos } from "@/lib/todos/order";
import { toTodo, type TodoRow } from "@/lib/todos/view";
import { createTodo, signOut } from "./actions";
import type { Notification } from "@/lib/notifications/copy";
import { LiveRefresh } from "./_components/live-refresh";
import { NotificationsBell } from "./_components/notifications-bell";
import { TodoForm } from "./_components/todo-form";
import { TodoItem } from "./_components/todo-item";

async function Todos() {
  const { supabase, user } = await requireUser();
  // RLS limits both queries: todos owned or accepted, and profiles of connected people.
  const [{ data, error }, profiles, notifications, unread, contacts] = await Promise.all([
    supabase
      .from("todos")
      .select(
        "id, owner_id, title, description, description_version, due_date, status, created_at, todo_pins(user_id), todo_members(user_id, joined_at, ended_at), todo_invites(id, invited_email, accepted_at, declined_at, revoked_at), todo_links(revoked_at), todo_description_history(id, author_name, previous, next, created_at)",
      ),
    supabase.from("profiles").select("id, display_name"),
    supabase
      .from("notifications")
      .select("id, kind, actor_name, todo_title, created_at, read_at")
      .order("id", { ascending: false })
      .limit(30),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
    supabase.from("invite_contacts").select("canonical, email").order("last_invited_at", { ascending: false }),
  ]);
  if (error || profiles.error || notifications.error || unread.error || contacts.error) throw new Error("Couldn't load your todos.");

  const names = new Map(profiles.data.map((p) => [p.id as string, p.display_name as string]));
  const todos = orderTodos((data as TodoRow[]).map((row) => toTodo(row, user.id, names)));

  return (
    <>
      <LiveRefresh />
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">todo-max</h1>
        <div className="flex min-w-0 items-center gap-3">
          <NotificationsBell userId={user.id} unread={unread.count ?? 0} notifications={notifications.data as Notification[]} />
          <form action={signOut} className="flex min-w-0 items-center gap-3 text-sm">
            <span className="truncate opacity-70">{user.email}</span>
            <button className="shrink-0 underline">Sign out</button>
          </form>
        </div>
      </header>
      <TodoForm action={createTodo} submitLabel="Add todo" />
      {todos.length === 0 ? (
        <p className="py-8 text-center opacity-70">No todos yet. Add your first one above.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {todos.map((todo) => (
            <TodoItem key={todo.id} todo={todo} suggestions={contacts.data} user={{ id: user.id, email: user.email ?? "" }} />
          ))}
        </ul>
      )}
    </>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-10">
      <Suspense fallback={<p className="opacity-70">Loading...</p>}>
        <Todos />
      </Suspense>
    </main>
  );
}
