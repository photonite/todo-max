"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { usePathname, useSearchParams } from "next/navigation";
import { useContext, useLayoutEffect, useMemo, useSyncExternalStore } from "react";
import { CloseTo } from "./close-todo";
import { iconButton, smallIconButton } from "./buttons";
import { Assignees, Count } from "./subtasks";
import { Checkbox } from "./checkbox";
import { AttachmentMark } from "./attachments";
import { Avatar } from "./avatar";
import { DueDate } from "./due-date";
import { DateField } from "./date-field";
import { hasDue } from "@/lib/todos/kinds";
import { Icon } from "./icon";
import { Rich } from "./rich";
import { freshSeeds, type Seed } from "./seed";
import { APP_NAME } from "@/lib/brand";
import { Mark } from "./wordmark";
import { Fetching } from "./fetch-activity";

/** The board's bar, which stays on top while scrolling on a wide screen and scrolls away on a phone, where it is transparent and notes would run under it. The loaded page and its loading fallback both draw it, so nothing moves when the data arrives. */
/** `named` is for a page whose header carries the open board's name, which takes the place of the app's name on a phone. */
export function BoardBar({ children, wrap, named }: { children?: React.ReactNode; wrap?: boolean; named?: boolean }) {
  return (
    <>
      <div aria-hidden className="board-bar-veil" />
      <header data-board-bar className={`relative z-20 sm:sticky sm:top-0 -mx-4 -mt-3 -mb-3 flex items-center gap-2 px-4 py-3 sm:gap-3 ${wrap ? "flex-wrap" : ""}`}>
        <h1 className={`font-hand text-xl font-bold sm:text-3xl ${named ? "max-sm:sr-only" : ""}`}><Link href="/" prefetch={false} scroll={false} className="flex items-center gap-1 sm:gap-1.5"><Mark className="size-5 shrink-0 sm:size-9" />{APP_NAME}</Link></h1>
        {children}
      </header>
    </>
  );
}

const dim = "skeleton-bar block rounded-full bg-foreground/10";
const bar = "skeleton-bar block h-3 rounded-full bg-foreground/15";

function Lines({ widths }: { widths: string[] }) {
  return widths.map((w, i) => <span key={i} className={bar} style={{ width: w }} />);
}

// A fixed set, so the fallback never changes between visits and nothing shifts at random.
const NOTES = [
  { color: "yellow", tilt: -0.8, paper: "plain", title: "70%", lines: ["95%", "80%", "55%"] },
  { color: "pink", tilt: 0.7, paper: "hstripes", title: "55%", lines: ["90%", "60%"] },
  { color: "blue", tilt: -0.5, paper: "plain", title: "80%", lines: ["85%", "92%", "70%", "40%"] },
  { color: "green", tilt: 0.9, paper: "polka", title: "60%", lines: ["75%"] },
  { color: "orange", tilt: -0.9, paper: "plain", title: "65%", lines: ["90%", "50%", "78%"] },
  { color: "lilac", tilt: 0.5, paper: "hstripes", title: "75%", lines: ["82%", "65%"] },
] as const;

type NoteSpec = { color: string; tilt: number; paper: string; title: string; lines: readonly string[] };

function Placeholder({ note }: { note: NoteSpec }) {
  return (
    <div data-color={note.color} data-paper={note.paper} className="note tilt flex flex-col gap-3 p-5" style={{ "--tilt": `${note.tilt}deg` } as React.CSSProperties}>
      <span className="skeleton-bar block h-5 rounded-full bg-foreground/25" style={{ width: note.title }} />
      <Lines widths={[...note.lines]} />
    </div>
  );
}

const circle = "skeleton-bar size-10 shrink-0 rounded-full bg-foreground/10";

/** Shown while the search page loads: the bar with a blank field and filters, and the empty board the results will be pinned to. */
export function SearchSkeleton() {
  const t = useTranslations("loading");
  return (
    <div role="status" aria-busy="true" aria-label={t("search")} data-testid="search-skeleton"><Fetching />
      <BoardBar wrap>
        <span aria-hidden className="skeleton-late block size-10 shrink-0 rounded-full bg-foreground/10" />
        <span aria-hidden className="skeleton-late block h-12 min-w-[11rem] flex-1 rounded-sm bg-foreground/10 max-sm:order-2 max-sm:basis-full sm:max-w-md" />
        <span aria-hidden className="skeleton-late block h-12 w-40 rounded-sm bg-foreground/10 max-sm:order-3 max-sm:basis-full" />
        <div aria-hidden className="skeleton-late ms-auto flex items-center gap-1 max-sm:order-1">
          <span className={circle} />
          <span className={circle} />
        </div>
      </BoardBar>
      <div aria-hidden className="skeleton-late mx-auto mt-6 min-h-[calc(100dvh-11rem)] w-full max-w-6xl rounded-[4px] border-[9px] border-[#8a5a2c]/60 bg-foreground/[0.04]" />
    </div>
  );
}

/** Blank notes in the board's grid, for when the header is already real and only the notes are on their way. */
export function NotesSkeleton({ immediate = false, colors }: { immediate?: boolean; colors?: readonly string[] }) {
  const list = colors ? colors.slice(0, 16).map((color, i) => ({ ...NOTES[i % NOTES.length], color })) : NOTES;
  return (
    <div aria-hidden data-testid="notes-skeleton" className={`${immediate ? "notes-enter" : "skeleton-late"} grid grid-cols-2 items-start gap-x-5 gap-y-8 pt-3 sm:grid-cols-3 sm:gap-x-8 sm:gap-y-9 lg:grid-cols-4`}>
      {list.map((n, i) => <Placeholder key={i} note={n} />)}
    </div>
  );
}

/** Shown while the board loads: the real bar with its controls dimmed, and a few blank notes. */
export function BoardSkeleton({ name }: { name?: string } = {}) {
  const t = useTranslations("loading");
  return (
    <div role="status" aria-busy="true" aria-label={t("board")} data-testid="board-skeleton"><Fetching />
      <BoardBar named>
        {name ? (
          <span dir="auto" data-testid="board-skeleton-name" className="min-w-0 truncate font-hand text-xl sm:text-2xl">{name}</span>
        ) : (
          <span aria-hidden className="skeleton-late block h-10 w-28 rounded-[3px] bg-foreground/10 sm:w-40" />
        )}
        <div aria-hidden className="skeleton-late ms-auto flex items-center gap-1">
          <span className={circle} />
          <span className={circle} />
          <span className={circle} />
        </div>
      </BoardBar>
      <NotesSkeleton />
    </div>
  );
}

/** What the board already knows of the todo being opened. */
export function known(path: string): Seed | null {
  if (typeof document === "undefined") return null;
  const id = path.split("/")[2];
  const raw = [...document.querySelectorAll<HTMLElement>("[data-seed]")].find((li) => li.dataset.id === id)?.dataset.seed;
  return raw ? (JSON.parse(raw) as Seed) : null;
}

const noop = () => () => {};
const seedOf = (path: string) => {
  if (typeof document === "undefined") return null;
  const id = path.split("/")[2];
  return [...document.querySelectorAll<HTMLElement>("[data-seed]")].find((li) => li.dataset.id === id)?.dataset.seed ?? freshSeeds.get(id) ?? null;
};

/**
 * What the board knows of the todo. While hydrating, the server's answer (nothing) is used, so a page with a board
 * beside it in the document cannot mismatch; the board's answer follows right after.
 */
export function useSeen(path: string): Seed | null {
  const raw = useSyncExternalStore(noop, () => seedOf(path), () => null);
  return useMemo(() => (raw ? (JSON.parse(raw) as Seed) : null), [raw]);
}

/** Shown while an open todo loads. The way back works straight away. */
export function TodoSkeleton({ id }: { id?: string } = {}) {
  const t = useTranslations("loading");
  const todo = useTranslations("todo");
  const path = usePathname();
  const seen = useSeen(id ? `/t/${id}` : path);
  const fromBoard = useSearchParams().get("from") === "board";
  // Opened from its parent's note, the way back is up, and says where to.
  const up = !!seen?.parent && !fromBoard;
  // Escape works while it loads, and goes where the loaded note would send it.
  const setDestination = useContext(CloseTo);
  const parentId = seen?.parent?.id;
  useLayoutEffect(() => {
    setDestination(up && parentId ? `/t/${parentId}` : "/");
    return () => setDestination("/");
  }, [up, parentId, setDestination]);
  const done = seen?.status === "done";
  const inert = "pointer-events-none flex size-11 shrink-0 items-center justify-center opacity-60";
  return (
    <div role="status" aria-busy="true" aria-label={t("todo")} data-testid="todo-skeleton" className="contents"><Fetching />
      {/* The same rows as the loaded note, so what is already known stays put and only the rest arrives. */}
      {seen?.parent && (up ? (
        <Link href={`/t/${seen.parent.id}`} scroll={false} onClick={() => { document.documentElement.dataset.nav = "up"; }} aria-label={`Back to ${seen.parent.title}`} className="-mx-1 -mb-6 mt-2 flex min-h-10 max-w-full items-center gap-1.5 self-start rounded-full py-1 pe-3 ps-2 text-sm note-muted motion-safe:transition hover:bg-foreground/[0.08]">
          <svg aria-hidden viewBox="0 0 24 24" className="size-5 shrink-0 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4 4 9l5 5" /><path d="M4 9h10a6 6 0 0 1 6 6v5" /></svg>
          <span dir="auto" className="min-w-0 truncate"><Rich text={seen.parent.title} /></span>
        </Link>
      ) : (
        <p className="-mb-7 flex min-h-9 max-w-full items-center gap-1.5 self-start pt-2 text-sm note-muted">
          <span className="shrink-0">in</span>
          <span dir="auto" className="min-w-0 truncate"><Rich text={seen.parent.title} /></span>
        </p>
      ))}
      <div className="-mx-2 flex items-start gap-1 pt-2">
        {!up && (
          <Link href="/" scroll={false} className={iconButton} aria-label={todo("backAll")} data-tooltip={todo("back")}>
            <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg>
          </Link>
        )}
        {seen?.kind !== "note" && (
          <span className={inert} aria-hidden>
            {seen ? <Checkbox size={30} checked={done} disabled readOnly tabIndex={-1} /> : <span className={`${dim} size-[30px]`} />}
          </span>
        )}
        {seen ? (
          <h2 dir="auto" data-testid="todo-skeleton-title" className={`min-w-0 flex-1 py-1 font-hand text-2xl leading-9 break-words ${done ? "line-through decoration-2" : ""}`}><Rich text={seen.title} /></h2>
        ) : (
          <span aria-hidden className="min-w-0 flex-1 py-3.5"><span className={`${bar} h-5`} style={{ width: "60%" }} /></span>
        )}
        {seen?.canStart && <span aria-hidden className={inert}><Icon e="✍️" /></span>}
        <span aria-hidden className={inert}>
          {seen ? <Icon e="📌" className={`text-xl ${seen.pinned ? "-rotate-45 drop-shadow" : "opacity-40 grayscale"}`} /> : <span className={`${dim} size-8`} />}
        </span>
      </div>
      {seen ? (
        seen.description && (
          <div className="-mt-3 flex items-start gap-3">
            <span aria-hidden className="mt-2.5 flex shrink-0">{seen.fresh ? <span className={circle} /> : <Avatar name={seen.owner.name} url={seen.owner.avatar} />}</span>
            <p dir="auto" data-testid="todo-skeleton-description" className="min-w-0 flex-1 pt-2 text-xl leading-8 break-words whitespace-pre-wrap"><Rich text={seen.description} /></p>
          </div>
        )
      ) : (
        <div aria-hidden className="skeleton-late flex flex-col gap-3"><Lines widths={["95%", "85%", "60%"]} /></div>
      )}
      <div className="-mt-4 flex items-center justify-between gap-3">
        <div className="note-muted text-sm">{seen && hasDue(seen.kind) && <span aria-hidden inert className="pointer-events-none block"><DateField name="dueDate" initial={seen.due ?? ""} status={seen.status} /></span>}</div>
        {seen && (
          <ul aria-hidden className="flex min-w-0 flex-wrap justify-end ps-4">
            {seen.people.map((p) => (
              <li key={p.id} className="-ms-4">
                <span className="relative flex h-11 w-9 items-center justify-center">
                  <span className="flex rounded-full ring-2 ring-[var(--note)]"><Avatar name={p.name} url={p.avatar} /></span>
                  {seen.assignees.includes(p.id) && <Icon e="🎯" className="!absolute end-0 bottom-0.5 text-xs leading-none" />}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {seen && seen.attachments.length > 0 && (
        <ul aria-hidden className="flex flex-col gap-1.5">
          {seen.attachments.map((a, i) => (
            <li key={i} className="flex items-center gap-1 text-sm">
              <span className="slip flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-1">
                <AttachmentMark url={a.url} />
                <span dir="auto" className="min-w-0 break-words"><Rich text={a.name} /></span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {seen && seen.subtasks.length > 0 && (
        // The same rows as the loaded list, so it does not move when it arrives.
        <section aria-hidden className="-mx-2 -mt-2">
          <ul className="flex flex-col">
            {seen.subtasks.map((t, i) => {
              const ticked = t.status === "done";
              return (
                <li key={i} className="pointer-events-none opacity-60">
                  <div className="flex items-start">
                    <span className="flex size-11 shrink-0 items-center justify-center">{t.kind === "note" ? <span className="text-xl leading-none">•</span> : <Checkbox size={24} checked={ticked} disabled readOnly tabIndex={-1} />}</span>
                    <span className="flex min-h-11 min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg px-1 py-1">
                      <span dir="auto" className={`min-w-0 flex-1 basis-24 font-hand text-lg leading-6 break-words ${ticked ? "line-through decoration-2" : ""}`}><Rich text={t.title} /></span>
                      {t.status === "in_progress" && <span className="shrink-0 text-base"><Icon e="✍️" /></span>}
                      <Count subtasks={t.count} />
                      {t.due && <span className="note-muted shrink-0 text-xs whitespace-nowrap"><DueDate date={t.due} status={t.status} compact /></span>}
                      <Assignees people={t.assignees} userId={seen.me} />
                    </span>
                    {t.kind !== "note" && <span className={`${smallIconButton} mt-1`}><Icon e="🎯" className={t.assignees.length ? "" : "opacity-50 grayscale"} /></span>}
                    {t.manages && <span className={`${smallIconButton} mt-1`}><Icon e="🗑️" /></span>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {/* Room for the activity, so the note does not jump when it arrives. */}
      <div aria-hidden data-testid="activity-skeleton" className="skeleton-panel flex h-28 flex-col justify-center gap-3 rounded-xl bg-foreground/[0.05] p-4">
        <span className={`${bar} h-3`} style={{ width: "70%" }} />
        <span className={`${bar} h-3`} style={{ width: "90%" }} />
        <span className={`${bar} h-3`} style={{ width: "45%" }} />
      </div>
    </div>
  );
}

/** Shown while an invitation loads. */
export function InviteSkeleton() {
  const t = useTranslations("loading");
  return (
    <div role="status" aria-busy="true" aria-label={t("invite")} data-testid="invite-skeleton" className="skeleton-late"><Fetching />
      <div aria-hidden data-color="yellow" className="note mx-auto flex w-full flex-col gap-3 p-6">
        <span className="skeleton-bar mx-auto block h-5 rounded-full bg-foreground/25" style={{ width: "60%" }} />
        <span className="skeleton-bar mx-auto block h-3 rounded-full bg-foreground/15" style={{ width: "85%" }} />
        <span className="skeleton-bar mx-auto block h-3 rounded-full bg-foreground/15" style={{ width: "50%" }} />
      </div>
    </div>
  );
}
