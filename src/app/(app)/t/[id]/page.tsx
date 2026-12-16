import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { ACTIVITY_COLUMNS, type ActivityRow } from "@/lib/todos/activity";
import { TODO_COLUMNS } from "@/lib/todos/query";
import { COMMENT_COLUMNS, type CommentRow } from "@/lib/todos/timeline";
import { toProfiles, toTodo, type TodoRow } from "@/lib/todos/view";
import { TodoScreen } from "../../../_components/todo-screen";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// One response for deleted, never existed and not yours, so a URL says nothing about which.
function NotAvailable() {
  return (
    <div data-testid="not-available" className="note-lift m-auto flex w-full max-w-sm flex-col items-center gap-3 px-6 py-16 text-center lg:rounded-2xl lg:bg-surface lg:py-10">
      <span aria-hidden className="text-5xl">🗒️</span>
      <p className="font-hand text-2xl">This todo isn&apos;t available.</p>
      <p className="text-sm">It may have been deleted, or it isn&apos;t shared with you.</p>
      <Link href="/" scroll={false} className="flex min-h-11 items-center underline">Back to your todos</Link>
    </div>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireUser();
  if (!UUID.test(id)) return <NotAvailable />;

  const [{ data, error }, profiles, contacts, activity, comments] = await Promise.all([
    supabase.from("todos").select(TODO_COLUMNS).eq("id", id).maybeSingle(),
    supabase.from("profiles").select("id, display_name, avatar_url"),
    supabase.from("invite_contacts").select("canonical, email").order("last_invited_at", { ascending: false }),
    supabase.from("todo_activity").select(ACTIVITY_COLUMNS).eq("todo_id", id).order("id", { ascending: false }),
    supabase.from("todo_entries").select(COMMENT_COLUMNS).eq("todo_id", id).is("deleted_at", null),
  ]);
  if (error || profiles.error || contacts.error || activity.error || comments.error) throw new Error("Couldn't load this todo.");
  if (!data) return <NotAvailable />;

  const people = toProfiles(profiles.data);
  const todo = toTodo(data as TodoRow, user.id, people);
  // Without generated types the client assumes an embed is a list; this one is to-one.
  const rows = activity.data as unknown as ActivityRow[];
  return <TodoScreen key={id} todo={todo} activity={rows} comments={comments.data as CommentRow[]} avatars={people} suggestions={contacts.data} user={{ id: user.id, email: user.email ?? "" }} />;
}

export default function TodoPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="m-auto p-4 text-sm">Loading...</p>}>
      <Detail params={params} />
    </Suspense>
  );
}
