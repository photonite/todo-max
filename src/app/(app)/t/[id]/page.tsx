import Link from "next/link";
import { Suspense } from "react";
import { TodoSkeleton } from "../../../_components/skeleton";
import { NoCard, TodoShell } from "../../../_components/todo-shell";
import { requireUser } from "@/lib/auth";
import { ACTIVITY_COLUMNS, type ActivityRow } from "@/lib/todos/activity";
import { TODO_COLUMNS } from "@/lib/todos/query";
import { COMMENT_COLUMNS, type CommentRow } from "@/lib/todos/timeline";
import { countBelow, toProfiles, toTodos, type OverviewRow, type TodoRow } from "@/lib/todos/view";
import { TodoScreen } from "../../../_components/todo-screen";
import { boardOf, type Board } from "@/lib/todos/boards";
import { isColor } from "@/lib/todos/notes";
import { getTranslations } from "next-intl/server";
import { Icon } from "../../../_components/icon";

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

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireUser();
  if (!UUID.test(id)) return <NotAvailable />;

  // All of them: the screen also shows the todo's subtasks, their counts and its parent's name.
  const [{ data, error }, overview, profiles, contacts, activity, comments, boardRows, placedRows, preference] = await Promise.all([
    supabase.from("todos").select(TODO_COLUMNS),
    supabase.rpc("todo_overview"),
    supabase.from("profiles").select("id, display_name, avatar_url"),
    supabase.from("invite_contacts").select("canonical, email").order("last_invited_at", { ascending: false }),
    supabase.from("todo_activity").select(ACTIVITY_COLUMNS).eq("todo_id", id).order("id", { ascending: false }),
    supabase.from("todo_entries").select(COMMENT_COLUMNS).eq("todo_id", id).is("deleted_at", null),
    supabase.from("boards").select("id, name, color").order("position"),
    supabase.from("todo_boards").select("todo_id, board_id"),
    supabase.from("board_preferences").select("default_name, default_color").maybeSingle(),
  ]);
  if (error || overview.error || profiles.error || contacts.error || activity.error || comments.error || boardRows.error || placedRows.error || preference.error) throw new Error("Couldn't load this todo.");
  const defaultName = preference.data?.default_name ?? (await getTranslations("boards"))("defaultName");
  const boards = [
    { id: null, name: defaultName, color: isColor(preference.data?.default_color ?? "") ? preference.data!.default_color : "yellow" },
    ...(boardRows.data ?? []),
  ] as Board[];
  const people = toProfiles(profiles.data);
  const todos = toTodos(data as TodoRow[], overview.data as OverviewRow[], user.id, people);
  const todo = todos.find((t) => t.id === id.toLowerCase());
  if (!todo) return <NotAvailable />;
  const parent = todos.find((t) => t.id === todo.parentId);
  const subtasks = todos.filter((t) => t.parentId === todo.id).sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  // Without generated types the client assumes an embed is a list; this one is to-one.
  const rows = activity.data as unknown as ActivityRow[];
  // The board it is on for this person: a subtask is on its parent's.
  const placed = new Map((placedRows.data ?? []).map((p) => [p.todo_id as string, p.board_id as string]));
  const boardId = boardOf(todo, new Map(todos.map((t) => [t.id, t])), placed);
  return <TodoScreen key={id} boards={boards} boardId={boardId} todo={todo} parent={parent ? { id: parent.id, title: parent.title } : null} subtasks={subtasks} below={countBelow(todos, todo.id)} activity={rows} comments={comments.data as CommentRow[]} avatars={people} suggestions={contacts.data} user={{ id: user.id, email: user.email ?? "" }} />;
}

export default function TodoPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <TodoShell>
      <Suspense fallback={<TodoSkeleton />}>
        <Detail params={params} />
      </Suspense>
    </TodoShell>
  );
}
