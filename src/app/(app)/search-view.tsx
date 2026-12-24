import { requireUser } from "@/lib/auth";
import type { Notification } from "@/lib/notifications/copy";
import { isBoardId } from "@/lib/todos/boards";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { iconButton } from "../_components/buttons";
import { AccountMenu } from "../_components/account-menu";
import { Footer } from "../_components/footer";
import { LiveRefresh } from "../_components/live-refresh";
import { NotificationsBell } from "../_components/notifications-bell";
import { SearchPage } from "../_components/search-page";
import { buildNotices } from "./notices";
import { loadSearchData } from "./search-data";
import * as LineArt from "../_components/art/line";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
/** A board as written in the address: "default" or an id. Anything else is no board. */
const asBoard = (v: string | undefined) => (v === "default" || (v !== undefined && isBoardId(v)) ? v : undefined);

export async function SearchView({ params }: { params: Promise<{ q?: string | string[]; scope?: string | string[]; from?: string | string[] }> }) {
  const t = await getTranslations("search");
  const { q, scope, from } = await params;
  const { supabase, user } = await requireUser();
  const [data, notifications, unread] = await Promise.all([
    loadSearchData(supabase, user.id),
    supabase
      .from("notifications")
      .select("id, kind, todo_id, board_id, invite_id, todo_invite_id, actor_name, todo_title, created_at, read_at, comment_count, actor_names")
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(30),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
  ]);
  if (notifications.error || unread.error) throw new Error("Couldn't load your notifications.");
  const notices = await buildNotices(supabase, user.id, notifications.data as Notification[], data.profiles);
  const me = data.people.get(user.id);

  // The board to offer narrowing to, and to go back to: the one searched, else the one the person came from.
  const narrowed = asBoard(one(scope));
  const origin = narrowed ?? asBoard(one(from));
  const known = (key: string | undefined) => key !== undefined && data.boards.some((b) => (b.id ?? "default") === key);
  const board = known(origin) ? origin : undefined;

  return (
    <>
      <LiveRefresh />
      <SearchPage
        back={
          <Link href={board && board !== "default" ? `/b/${board}` : "/"} aria-label={t("back")} data-tooltip={t("back")} data-testid="search-back" className={iconButton}>
            <LineArt.BackGlyph className="size-6 rtl:-scale-x-100" />
          </Link>
        }
        actions={
          <>
            <NotificationsBell userId={user.id} unread={unread.count ?? 0} notifications={notices} />
            <AccountMenu name={me?.name ?? user.email ?? "?"} email={user.email ?? ""} avatar={me?.avatar ?? null} />
          </>
        }
        cards={data.cards}
        boards={data.boards}
        owners={data.owners}
        assignees={data.assignees}
        initialQuery={one(q) ?? ""}
        board={board}
        initialOnly={board !== undefined && narrowed === board}
      />
      <Footer />
    </>
  );
}
