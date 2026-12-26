import { BOARD_NAME_MAX, MAX_BOARDS, nameLength, nextColor, normalizeName } from "@/lib/todos/boards";
import { hasDue } from "@/lib/todos/kinds";
import { randomColor, type Color } from "@/lib/todos/notes";
import type { ImportBoard, ImportCard, ImportPlan } from "./parse";

/** Where a card file's cards go: Unsorted, Focus (the default board), or a board, which may be one shared with others. */
export type Place = "unsorted" | "focus" | { board: string; shared: boolean };

/** The person's own boards as they are now: the names a new board must not take (the default board's too), the colours in use and where the last one is. */
export type Existing = { names: string[]; colors: Color[]; positions: number[] };

type PayloadPlace = { kind: "unsorted" } | { kind: "focus" } | { kind: "board"; board: string; shared: boolean };
type PayloadInner = { title: string; kind: ImportCard["kind"]; description: string | null; due_date: string | null; status: ImportCard["status"]; attachments: ImportCard["attachments"]; cards: PayloadInner[] };
type PayloadCard = PayloadInner & { color: Color; paper: string; frame: string | null; size: string | null };
type PayloadBoard = { name: string; color: Color; surface: ImportBoard["surface"]; tint: ImportBoard["tint"]; sort: ImportBoard["sort"]; position: number };
/** What the database function `import_plan` makes, in one transaction: each group's board if it has one, and its cards. */
export type Payload = { groups: { board: PayloadBoard | null; place: PayloadPlace; cards: PayloadCard[] }[] };

/** The name as it is, else "Name (2)", "Name (3)": cut short so the whole stays within what a board name can be. */
export function uniqueName(name: string, taken: readonly string[]): string {
  const used = new Set(taken.map(normalizeName));
  if (!used.has(normalizeName(name))) return name;
  for (let n = 2; ; n++) {
    const suffix = ` (${n})`;
    const candidate = `${[...name].slice(0, BOARD_NAME_MAX - nameLength(suffix)).join("").trimEnd()}${suffix}`;
    if (!used.has(normalizeName(candidate))) return candidate;
  }
}

const inner = (card: ImportCard): PayloadInner => ({
  title: card.title, kind: card.kind, description: card.description, due_date: hasDue(card.kind) ? card.dueDate : null, status: card.status,
  attachments: card.attachments, cards: card.cards.map(inner),
});
// A card with no colour of its own gets one, as a card made by hand does.
const top = (card: ImportCard): PayloadCard => ({
  ...inner(card), color: card.look.color ?? randomColor(), paper: card.look.paper ?? "plain", frame: card.look.frame, size: card.look.size,
});
const placeOf = (place: Place): PayloadPlace => (typeof place === "object" ? { kind: "board", ...place } : { kind: place });

/**
 * What the database is asked to make for a plan, with each new board's name, colour and position worked out from the person's boards.
 * A board file or a file of everything makes its own boards, and the cards of a file of everything that were in Unsorted go there;
 * `into` is where a card file's cards go. More boards than a person may have is refused before anything is asked.
 */
export function importPayload(plan: ImportPlan, existing: Existing, into: Place = "unsorted"): { ok: true; payload: Payload } | { ok: false; reason: "tooManyBoards" } {
  const groups = plan.scope === "all"
    ? [...(plan.boards ?? []), { board: null, cards: plan.cards }]
    : [{ board: plan.board ?? null, cards: plan.cards }];
  const making = groups.filter((g) => g.board).length;
  // Each board of a person's own has a position; the default board is not one of them, so they may have one fewer than the most.
  if (making && existing.positions.length + making > MAX_BOARDS - 1) return { ok: false, reason: "tooManyBoards" };
  const taken = [...existing.names];
  const colors = [...existing.colors];
  let position = existing.positions.length ? Math.max(...existing.positions) : 0;
  return {
    ok: true,
    payload: {
      groups: groups.map((group) => {
        if (!group.board) return { board: null, place: plan.scope === "all" ? { kind: "unsorted" } : placeOf(into), cards: group.cards.map(top) };
        const name = uniqueName(group.board.name, taken);
        taken.push(name);
        const color = group.board.color ?? nextColor(colors);
        colors.push(color);
        position += 1024;
        const { surface, tint, sort } = group.board;
        return { board: { name, color, surface, tint, sort, position }, place: { kind: "unsorted" }, cards: group.cards.map(top) };
      }),
    },
  };
}
