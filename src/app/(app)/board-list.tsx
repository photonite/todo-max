import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { ViewTransition } from "react";
import { requireUser } from "@/lib/auth";
import { boardOf, buildBoards, buildPlacements, buildSharedBoards, isBoardId, MAX_BOARDS, onBoard as isOnBoard, UNSORTED, unsortedBoard } from "@/lib/todos/boards";
import { orderTodos, splitDone } from "@/lib/todos/order";
import { TODO_COLUMNS } from "@/lib/todos/query";
import { toProfiles, toTodos, type OverviewRow, type TodoRow } from "@/lib/todos/view";
import type { Notification } from "@/lib/notifications/copy";
import { buildNotices } from "./notices";
import { AccountMenu } from "@/components/account/account-menu";
import { Bricks } from "@/components/board/bricks";
import { SearchBox } from "@/components/search/search-box";
import { Filters, NoMatch } from "@/components/board/filters";
import { BoardName, BoardPeople } from "@/components/board/board-name";
import { BoardBody, BoardSurface } from "@/components/board/board-switch-view";
import { Footer } from "@/components/ui/footer";
import { SortMenu } from "@/components/board/sort-menu";
import { MoreMenu } from "@/components/board/more-menu";
import { factsOf } from "@/lib/todos/filters";
import { boardCard, type BoardCard } from "@/lib/todos/search";
import { BoardSearchProvider } from "@/components/search/board-search";
import { EverywhereSwap } from "@/components/search/search-page";
import { ScrollTop } from "@/components/ui/scroll-top";
import { LeaveEmptyUnsorted } from "@/components/board/leave-empty-unsorted";
import { LiveRefresh } from "@/components/saving/live-refresh";
import { LocaleSync } from "@/components/account/locale-sync";
import { NewTodo } from "@/components/card/new-todo";
import { EmptyBoard } from "@/components/card/pending-notes";
import { NotificationsBell } from "@/components/account/notifications-bell";
import { BoardBar } from "@/components/card/skeleton";
import { TodoNote } from "@/components/card/todo-row";
import { BoardSelectionProvider, SelectionBar, SelectToggle } from "@/components/board/board-selection";

/** The list of notes on one board: `null` is the default board. */
export async function BoardList({ board }: { board: string | null }) {
  const t = await getTranslations("board");
  const tb = await getTranslations("boards");
  const { supabase, user } = await requireUser();
  // RLS limits every query: todos owned or joined, and profiles of connected people.
  const [{ data, error }, overview, comments, profiles, notifications, unread, spots, preference, settings, boardRows, placedRows, sharedBoards, sharedCards, sharedSorts, memberships, focusRows] = await Promise.all([
    supabase.from("todos").select(TODO_COLUMNS),
    supabase.rpc("todo_overview"),
    supabase.from("todo_entries").select("todo_id").is("deleted_at", null),
    supabase.from("profiles").select("id, display_name, avatar_url"),
    supabase
      .from("notifications")
      .select("id, kind, todo_id, board_id, invite_id, todo_invite_id, actor_name, todo_title, created_at, read_at, comment_count, actor_names")
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(30),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
    supabase.from("todo_positions").select("todo_id, position"),
    supabase.from("board_preferences").select("sort, unsorted_sort, default_name, default_color, default_surface, default_surface_tint").maybeSingle(),
    supabase.from("user_settings").select("locale").maybeSingle(),
    supabase.from("boards").select("id, name, color, sort, surface, surface_tint, is_shared, share_order, share_styling").order("position"),
    supabase.from("todo_boards").select("todo_id, board_id"),
    supabase.rpc("get_shared_boards"),
    supabase.from("board_cards").select("todo_id, board_id, shared_pinned, shared_position, shared_frame, shared_size"),
    supabase.from("board_member_sorts").select("board_id, sort"),
    supabase.from("board_members").select("board_id, user_id, role").is("ended_at", null),
    supabase.from("todo_focus").select("todo_id"),
  ]);
  if (focusRows.error || boardRows.error || placedRows.error || sharedBoards.error || sharedCards.error || sharedSorts.error || memberships.error) throw new Error("Couldn't load your boards.");
  const roles = new Map((memberships.data ?? []).filter((m) => m.user_id === user.id).map((m) => [m.board_id, m.role]));
  const boards = [
    ...buildBoards(preference.data, boardRows.data ?? [], tb("defaultName")),
    ...buildSharedBoards(sharedBoards.data ?? [], sharedSorts.data ?? []).map((b) => ({ ...b, canManage: b.id !== null && roles.get(b.id) === "admin" })),
    unsortedBoard(tb("unsorted")),
  ];
  const current = boards.find((b) => b.id === board);
  // An address that is not one of the person's boards stays at the URL and reports that it is unavailable.
  if (board !== null && ((board !== UNSORTED && !isBoardId(board)) || !current)) {
    const unavailable = await getTranslations("notAvailable");
    return (
      <div data-testid="not-available-board" className="note-lift m-auto flex w-full max-w-sm flex-col items-center gap-3 px-6 py-16 text-center lg:rounded-2xl lg:bg-surface lg:py-10">
        <p className="font-hand text-2xl">{unavailable("boardTitle")}</p>
        <p className="text-sm">{unavailable("boardHint")}</p>
        <Link href="/" scroll={false} className="flex min-h-11 items-center underline">{unavailable("boardBack")}</Link>
      </div>
    );
  }
  if (error || overview.error || comments.error || profiles.error || notifications.error || unread.error || spots.error || preference.error) throw new Error("Couldn't load your todos.");

  const notices = await buildNotices(supabase, user.id, notifications.data as Notification[], profiles.data ?? []);

  const people = toProfiles(profiles.data);
  const me = people.get(user.id);
  const boardPeople: { id: string; name: string; avatar: string | null; owner: boolean; admin?: boolean; you?: boolean }[] = [];
  if (current!.isShared) {
    const ownerId = current!.guest ? current!.ownerId : user.id;
    if (!ownerId) throw new Error("Couldn't load the board owner.");
    const ids = [ownerId, ...(memberships.data ?? []).filter((m) => m.board_id === board && m.user_id !== ownerId).map((m) => m.user_id)];
    if (!ids.includes(user.id)) ids.splice(1, 0, user.id);
    for (const id of ids) {
      const person = people.get(id);
      boardPeople.push({ id, name: person?.name || tb("unknownMember"), avatar: person?.avatar ?? null, owner: id === ownerId, admin: (memberships.data ?? []).some((m) => m.board_id === board && m.user_id === id && m.role === "admin"), you: id === user.id });
    }
  }
  const todos = toTodos(data as TodoRow[], overview.data as OverviewRow[], user.id, people);
  // A subtask is shown inside its parent. It gets a note of its own if pinned, or if the parent is not the viewer's to see.
  const commentCounts = new Map<string, number>();
  for (const c of comments.data ?? []) commentCounts.set(c.todo_id, (commentCounts.get(c.todo_id) ?? 0) + 1);
  const oldestFirst = [...todos].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  const under = (id: string) => oldestFirst.filter((t) => t.parentId === id);
  // Unsorted keeps its own sort in the person's preferences, and no custom order: there is nothing to drag cards into.
  const sort = (current!.unsorted ? preference.data?.unsorted_sort : current!.sort) as NonNullable<typeof current>["sort"] ?? "newest";
  const sortBoard = board;
  // When the members of a shared board keep its order together, the pins and places are the board's. The same for frames and sizes.
  const cards = new Map((sharedCards.data ?? []).filter((p) => p.board_id === board).map((p) => [p.todo_id, p]));
  const togetherOrder = !!current!.isShared && !!current!.shareOrder;
  const togetherLook = !!current!.isShared && !!current!.shareStyling;
  const positions = new Map(togetherOrder
    ? [...cards.values()].filter((c) => c.shared_position !== null).map((c) => [c.todo_id, c.shared_position as number])
    : (spots.data ?? []).map((p) => [p.todo_id, p.position]));
  // A todo is on one board for each person, and a subtask is on its parent's.
  const byId = new Map(todos.map((t) => [t.id, t]));
  const placements = buildPlacements(placedRows.data ?? [], focusRows.data ?? [], sharedCards.data ?? []);
  const common = new Map((sharedCards.data ?? []).filter((p) => p.board_id === board).map((p) => [p.todo_id as string, p.board_id as string]));
  const shown = todos.map((t) => {
    const card = cards.get(t.id);
    if (!card || (!togetherOrder && !togetherLook)) return t;
    return {
      ...t,
      ...(togetherOrder && { pinned: card.shared_pinned }),
      ...(togetherLook && { frame: (card.shared_frame as typeof t.frame) ?? null, size: (card.shared_size as typeof t.size) ?? null }),
    };
  });
  const onBoard = shown.filter((t) => (!t.parentId || t.pinned) && (current!.isShared ? boardOf(t, byId, common) === board : isOnBoard(t, byId, placements, board)));
  const { active, done } = splitDone(orderTodos(onBoard, sort, positions));
  // The person's own order, shown or not, so a note dragged while sorted another way still goes into it.
  const custom = splitDone(orderTodos(onBoard, "custom", positions)).active.map((t) => t.id);

  // Unsorted is only there while it has cards.
  const emptyUnsorted = board === UNSORTED && !active.length && !done.length;
  const notes = [...active, ...done];
  const facts = notes.map((t) => factsOf(t, todos));
  const present = (list: { id: string; name: string; avatar: string | null }[]) => [...new Map(list.map((p) => [p.id, p])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const owners = present(notes.map((t) => t.owner));
  const assigneeIds = new Set(facts.flatMap((f) => f.assignees));
  const assignees = present(todos.flatMap((t) => t.assignees).filter((p) => assigneeIds.has(p.id)));
  const filters = { facts, owners, assignees };
  // What the board's search looks through: each note, and every subtask under it at any depth.
  const searchable: BoardCard[] = notes.flatMap((note) => {
    const found = [boardCard(note, note.id)];
    const visit = (id: string) => { for (const sub of under(id)) { found.push(boardCard(sub, note.id)); visit(sub.id); } };
    visit(note.id);
    return found;
  });

  // What the selection bar needs: where the cards are now, who may move them, and where they can go.
  const here = { place: board === null ? "focus" : board === UNSORTED ? null : board, shared: !!current!.isShared, manages: !current!.guest || !!current!.canManage };
  const selectable = notes.map((t) => ({ id: t.id, title: t.title, owned: t.role === "owner", subtask: !!t.parentId }));
  const targets = boards.filter((b) => !b.unsorted && b !== current).map((b) => ({ place: b.id ?? "focus", name: b.name, color: b.color, shared: !!b.isShared }));

  return (
    <BoardSearchProvider board={board} cards={searchable}>
      <BoardSelectionProvider board={board}>
      <LiveRefresh />
      {emptyUnsorted && <LeaveEmptyUnsorted />}
      <ScrollTop board={board} />
      <LocaleSync saved={settings.data?.locale ?? null} />
      {/* Opening another board crossfades the old one into the new one, surface and notes. The surface is named in the styles, as one
          layer that changes in place: a layer only the new page has would be stacked over the header and footer. */}
      <BoardSurface surface={current!.surface} tint={current!.tint} shared={current!.isShared} />
      <BoardBar named>
        {/* While searching, the field takes the place of the new-note button, the name and the sort, and on a phone of all but the filters. */}
        <span data-searching-hide className="contents"><NewTodo board={board === UNSORTED ? null : board} shared={current!.isShared} logo /></span>
        <div data-searching-hide dir="ltr" className="flex min-w-0 items-center gap-1">
          <BoardName id={current!.id} name={current!.name} color={current!.color} shared={current!.isShared} editable={!current!.unsorted && (!current!.guest || current!.canManage)} />
        </div>
        <div data-search-group className="ms-auto flex shrink-0 items-center gap-1">
          <SearchBox name={current!.name} filters={<Filters {...filters} />} />
          <span data-searching-hide className="contents"><SelectToggle /><SortMenu sort={sort} board={sortBoard} guest={current!.guest} /></span>
          <span data-searching-hide-phone className="contents">
            <MoreMenu unread={unread.count ?? 0} sort={sort} boardId={current!.id} editable={!current!.unsorted && (!current!.guest || !!current!.canManage)} people={current!.isShared ? boardPeople : undefined} />
            <span aria-hidden className="mx-1 h-6 w-px bg-foreground/15 max-sm:hidden" />
            <NotificationsBell userId={user.id} unread={unread.count ?? 0} notifications={notices} />
            <AccountMenu name={me?.name ?? user.email ?? "?"} email={user.email ?? ""} avatar={me?.avatar ?? null} />
          </span>
        </div>
      </BoardBar>
      <BoardBody>
      <EverywhereSwap>
      <ViewTransition key={board ?? "default"} default="none" enter="board-swap" exit="board-swap">
        <>
        {current!.isShared && current!.id && <BoardPeople boardId={current!.id} people={boardPeople} />}
        {active.length + done.length === 0 ? (
          <EmptyBoard board={board}>
            <div data-color="yellow" className="note mx-auto mt-10 flex w-56 -rotate-2 flex-col gap-2 p-6 text-center">
              <p className="font-hand text-2xl">{t("empty")}</p>
              <p className="text-sm">{t("emptyHint")}</p>
            </div>
          </EmptyBoard>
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
              board={board === UNSORTED ? null : board}
              fixed={board === UNSORTED}
              guest={current!.guest}
              active={active.map((t) => t.id)}
              custom={custom}
              pinned={active.filter((t) => t.pinned).map((t) => t.id)}
              // A subtask is on the board only while pinned, so unpinning it takes it off.
              leaves={active.filter((t) => t.pinned && t.parentId).map((t) => t.id)}
              items={notes.map((todo) => ({ id: todo.id, title: todo.title, node: <TodoNote key={todo.id} todo={todo} origin={current!.isShared ? null : board ?? "focus"} subtasks={under(todo.id)} comments={commentCounts.get(todo.id) ?? 0} parentTitle={todos.find((t) => t.id === todo.parentId)?.title} userId={user.id} sharedBoard={current!.isShared ? board : null} viewingBoard={board} /> }))}
            />
          </>
        )}
        </>
      </ViewTransition>
      <NoMatch {...filters} />
      </EverywhereSwap>
      </BoardBody>
      <SelectionBar here={here} cards={selectable} targets={targets} canCreate={(boardRows.data ?? []).length < MAX_BOARDS - 1} />
      <Footer />
      </BoardSelectionProvider>
    </BoardSearchProvider>
  );
}

