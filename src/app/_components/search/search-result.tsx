import Link from "next/link";
import { LinkPending } from "@/app/_components/saving/fetch-activity";
import { useTranslations } from "next-intl";
import { todoHref } from "../../../lib/todos/boards";
import { tilt, type Frame } from "../../../lib/todos/notes";
import { pieces, type Hit, type Range, type SearchBoard } from "../../../lib/todos/search";
import { PeopleGlyph } from "@/app/_components/ui/glyphs";
import { Checkbox } from "@/app/_components/ui/checkbox";
import { Fit } from "@/app/_components/board/fit-title";
import { FrameMark } from "@/app/_components/card/frame";


/** The board a card is opened on: the one the person is on if the card is there, else the first it is on. */
export const boardFor = (boards: readonly (string | null)[], preferred?: string | null): string | null =>
  preferred !== undefined && boards.includes(preferred) ? preferred : boards[0] ?? null;

export const resultHref = (hit: Hit, board: string | null) => todoHref(hit.card.id, board, !!hit.card.parentId, board ?? "focus");

function Marked({ text, ranges }: { text: string; ranges: Range[] }) {
  return (
    <>
      {pieces(text, ranges).map((p, i) => p.hit
        ? <mark key={i} className="rounded-sm bg-orange-500/35 px-px text-inherit">{p.text}</mark>
        : p.text)}
    </>
  );
}

/** A found card, drawn as a note as on a board: its colour, its title with the words marked, and where it is. */
export function SearchResult({ hit, boards, preferred, showBoard }: {
  hit: Hit;
  boards: readonly SearchBoard[];
  /** The board the person is on, so a card that is there opens there. */
  preferred?: string | null;
  /** Put the board's name on the note, on a strip of tape. */
  showBoard?: boolean;
}) {
  const t = useTranslations("search");
  const tf = useTranslations("filters");
  const group = hit.card.facts.status;
  const label = group === "note" ? t("note") : tf(group);
  const target = boardFor(hit.card.boards, preferred);
  const where = hit.card.boards.length ? boards.find((b) => b.id === target) : undefined;
  const done = hit.card.status === "done";
  const small = hit.card.size === "small";
  return (
      <Link
        href={resultHref(hit, target)}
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
