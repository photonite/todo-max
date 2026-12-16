import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { TODO_COLUMNS } from "@/lib/todos/query";
import { toTodo, type TodoRow } from "@/lib/todos/view";
import { TodoScreen } from "../../../_components/todo-screen";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// One response for deleted, never existed and not yours, so a URL says nothing about which.
function NotAvailable() {
  return (
    <div data-testid="not-available" className="flex flex-col items-center gap-3 py-16 text-center">
      <p>This todo isn&apos;t available.</p>
      <Link href="/" scroll={false} className="flex min-h-11 items-center underline">Back to your todos</Link>
    </div>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireUser();
  if (!UUID.test(id)) return <NotAvailable />;

  const [{ data, error }, profiles, contacts] = await Promise.all([
    supabase.from("todos").select(TODO_COLUMNS).eq("id", id).maybeSingle(),
    supabase.from("profiles").select("id, display_name"),
    supabase.from("invite_contacts").select("canonical, email").order("last_invited_at", { ascending: false }),
  ]);
  if (error || profiles.error || contacts.error) throw new Error("Couldn't load this todo.");
  if (!data) return <NotAvailable />;

  const names = new Map(profiles.data.map((p) => [p.id as string, p.display_name as string]));
  const todo = toTodo(data as TodoRow, user.id, names);
  return <TodoScreen key={id} todo={todo} suggestions={contacts.data} user={{ id: user.id, email: user.email ?? "" }} />;
}

export default function TodoPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="p-4 opacity-70">Loading...</p>}>
      <Detail params={params} />
    </Suspense>
  );
}
