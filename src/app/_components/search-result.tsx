import Link from "next/link";
import { LinkPending } from "./fetch-activity";
import { useTranslations } from "next-intl";
import { todoHref } from "@/lib/todos/boards";
import { tilt, type Frame } from "@/lib/todos/notes";
import { pieces, type Hit, type Range, type SearchBoard } from "@/lib/todos/search";
import { PeopleGlyph } from "./glyphs";
import { Checkbox } from "./checkbox";
import { Fit } from "./fit-title";
import { FrameMark } from "./frame";
import { Icon, type IconName } from "./icon";

/** What tells a card's kind and status apart in one glance: a todo shows where it is, a note shows it is only a note. */
const STATUS_ICON: Record<"todo" | "doing" | "done" | "note", IconName> = { todo: "🗒️", doing: "✍️", done: "✅", note: "📝" };

/** The board a card is opened on: the one the person is on if the card is there, else the first it is on. */
export const boardFor = (boards: readonly (string | null)[], preferred?: string | null): string | null =>
  preferred !== undefined && boards.includes(preferred) ? preferred : boards[0] ?? null;

export const resultHref = (hit: Hit, board: string | null) => todoHref(hit.card.id, board, !!hit.card.parentId, board ?? "focus");

function Marked({ text, ranges }: { text: string; ranges: Range[] }) {
  return (
    <>
      {pieces(text, ranges).map((p, i) => p.hit
        ? <mark key={i} className="rounded-sm bg-yellow-200/80 px-px text-inherit dark:bg-yellow-500/40">{p.text}</mark>
        : p.text)}
    </>
  );
}

/** A found card: its colour, its title with the words marked, and where it is. Used by the quick search and the search page. */
export function SearchResult({ hit, boards, preferred, active, onOpen, id, role, pinned, showBoard }: {
  hit: Hit;
  boards: readonly SearchBoard[];
  /** The board the person is on, so a card that is there opens there. */
  preferred?: string | null;
  active?: boolean;
  onOpen?: () => void;
  id?: string;
  role?: "option";
  /** Drawn as a note pinned on a board that is already shown around it: no board behind it and no board name. */
  pinned?: boolean;
  /** Put the board's name on a pinned note, on a strip of tape. */
  showBoard?: boolean;
}) {
  const t = useTranslations("search");
  const tf = useTranslations("filters");
  const frame = hit.card.frame as Frame | null;
  const group = hit.card.facts.status;
  const label = group === "note" ? t("note") : tf(group);
  const target = boardFor(hit.card.boards, preferred);
  const where = hit.card.boards.length ? boards.find((b) => b.id === target) : undefined;
  const done = hit.card.status === "done";
  if (pinned) {
    const small = hit.card.size === "small";
    return (
      <Link
        id={id}
        href={resultHref(hit, target)}
        onClick={onOpen}
        data-testid="search-result"
        data-look={JSON.stringify({ color: hit.card.color, paper: hit.card.paper, frame: hit.card.frame })}
        data-color={hit.card.color}
        data-paper={hit.card.paper}
        data-size={hit.card.size ?? undefined}
        style={{ "--tilt": `${tilt(hit.card.id)}deg` } as React.CSSProperties}
        className={`note tilt lifts relative flex min-h-16 flex-col ${hit.card.size === "large" ? "col-span-2" : ""} ${done ? "opacity-80" : ""}`}
      >
        <LinkPending />
        <FrameMark frame={hit.card.frame as Frame | null} />
        {/* The board it is on, as a small strip of tape across the top corner. */}
        {showBoard && where && (
          <span data-color={where.color} data-testid="search-board-tape" className="pointer-events-none absolute -top-4 start-3 z-10 max-w-[70%] -rotate-3 truncate rounded-[1px] bg-[color-mix(in_srgb,var(--note)_80%,transparent)] px-2.5 py-0.5 text-xs text-[#1f1f1f] shadow-[0_1px_2px_rgb(0_0_0/0.25)] [clip-path:polygon(0_0,3%_20%,0_40%,3%_60%,0_80%,2%_100%,100%_100%,97%_80%,100%_60%,97%_40%,100%_20%,98%_0)]">
            {where.shared && <PeopleGlyph className="me-1 inline size-3 align-[-1px]" />}
            <span dir="auto">{where.name}</span>
          </span>
        )}
        {/* The same face as a note on a board: a todo has its checkbox, ticked when done, and a note has none. It only shows; the card opens on a press. */}
        <span className="flex items-start">
          {group !== "note" && (
            <span data-testid="search-kind" data-kind={hit.card.kind} data-status={group} data-tooltip={label} className="pointer-events-none mt-1 flex size-11 shrink-0 items-center justify-center">
              <Checkbox checked={group === "done"} readOnly tabIndex={-1} aria-label={label} />
            </span>
          )}
          <span className={`flex min-h-13 min-w-0 flex-1 flex-col justify-center gap-1 pb-2 pe-3 pt-2 break-words ${group === "note" ? "ps-4" : ""}`}>
            {hit.card.parentId && <span dir="auto" className="note-muted truncate text-xs">{t("inNote", { note: hit.card.noteTitle })}</span>}
            <Fit text={hit.card.title} dir="auto" className={`min-w-0 break-words font-hand ${hit.card.size === "large" ? "text-2xl leading-8" : small ? "text-lg leading-6" : "text-xl leading-7"} ${done ? "line-through decoration-2" : ""}`}>
              <Marked text={hit.card.title} ranges={hit.title} />
            </Fit>
            {/* As on a board, the start of the description; when the words are further in, the part around them. */}
            {!small && (hit.snippet || hit.card.description) && (
              <span dir="auto" className={`note-muted ${hit.card.size === "large" ? "line-clamp-6 text-sm" : "line-clamp-2 text-xs"}`}>
                {hit.snippet ? <Marked text={hit.snippet.text} ranges={hit.snippet.ranges} /> : hit.card.description}
              </span>
            )}
          </span>
        </span>
      </Link>
    );
  }
  return (
    <Link
      id={id}
      role={role}
      aria-selected={role ? !!active : undefined}
      href={resultHref(hit, target)}
      onClick={onOpen}
      data-testid="search-result"
      data-look={JSON.stringify({ color: hit.card.color, paper: hit.card.paper, frame: hit.card.frame })}
      data-active={active || undefined}
      data-surface={where?.surface ?? "dots"}
      data-tint={where?.tint ?? "natural"}
      className={`surface-swatch relative my-1 flex items-center gap-4 rounded-lg border border-black/20 p-2 outline-offset-2 data-[active]:outline data-[active]:outline-2 data-[active]:outline-foreground hover:brightness-95 ${done ? "opacity-80" : ""}`}
    >
      <LinkPending />
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#fffdf5] shadow-sm" role="img" aria-label={label} data-tooltip={label} data-testid="search-kind" data-kind={hit.card.kind} data-status={group}>
        <Icon e={STATUS_ICON[group]} className="size-5" />
      </span>
      <span data-color={hit.card.color} data-paper={hit.card.paper} className="note relative block min-w-0 flex-1 rounded-sm text-[#1f1f1f] shadow-md"><FrameMark frame={frame} compact /><span className="slip flex items-start gap-2 rounded-sm px-2.5 py-2">
        <span className="min-w-0 flex-1">
        <Fit text={hit.card.title} dir="auto" className={`block break-words font-hand text-lg leading-5 ${done ? "line-through decoration-2" : ""}`}>
          <Marked text={hit.card.title} ranges={hit.title} />
        </Fit>
        {hit.snippet && (
          <span dir="auto" className="mt-0.5 block break-words text-xs opacity-70"><Marked text={hit.snippet.text} ranges={hit.snippet.ranges} /></span>
        )}
        {(hit.card.parentId || done) && (
          <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs opacity-80">
            {hit.card.parentId && <span dir="auto">{t("inNote", { note: hit.card.noteTitle })}</span>}
            {done && <span className="inline-flex items-center gap-1"><Icon e="✅" className="size-4" /><span className="sr-only">{t("done")}</span></span>}
          </span>
        )}
        </span>
      </span></span>
      {where && (
        <span data-color={where.color} className="flex max-w-[35%] shrink-0 items-center gap-1 rounded-sm bg-[var(--note)] px-2 py-1 text-xs text-[#1f1f1f] shadow-md">
          {where.shared && <PeopleGlyph className="size-3.5 shrink-0" />}
          <span dir="auto" className="truncate">{where.name}</span>
        </span>
      )}
    </Link>
  );
}
