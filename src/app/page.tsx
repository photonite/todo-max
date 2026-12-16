import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { orderTodos } from "@/lib/todos/order";
import { createTodo, signOut } from "./actions";
import { TodoForm } from "./_components/todo-form";
import { TodoItem, type Todo } from "./_components/todo-item";

async function Todos() {
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase
    .from("todos")
    .select("id, title, description, due_date, status, created_at, todo_pins(user_id)")
    .eq("owner_id", user.id);
  if (error) throw new Error("Couldn't load your todos.");

  const todos = orderTodos(
    data.map(({ todo_pins, ...todo }) => ({ ...todo, pinned: todo_pins.length > 0 }) as Todo),
  );

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">todo-max</h1>
        <form action={signOut} className="flex min-w-0 items-center gap-3 text-sm">
          <span className="truncate opacity-70">{user.email}</span>
          <button className="shrink-0 underline">Sign out</button>
        </form>
      </header>
      <TodoForm action={createTodo} submitLabel="Add todo" />
      {todos.length === 0 ? (
        <p className="py-8 text-center opacity-70">No todos yet. Add your first one above.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {todos.map((todo) => (
            <TodoItem key={todo.id} todo={todo} />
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
