import { BOARD_NAME_MAX, MAX_BOARDS, nameLength, normalizeName } from "@/lib/todos/boards";
import type { ImportBoard, ImportCard, ImportPlan } from "./parse";

/** Where a card file's cards go: Unsorted, Focus (the default board), or a board, which may be one shared with others. */
export type Place = "unsorted" | "focus" | { board: string; shared: boolean };

/** What import needs from the database: each is a write the app already makes for a person, so nothing is made that one could not make. */
export type Writer = {
  /** The names a new board must not take (the person's boards and the default one) and how many boards of their own they have. */
  boards(): Promise<{ names: string[]; count: number }>;
  /** `id` is chosen by the caller, so a board whose answer was lost can still be deleted. A create that throws with `uncertain: true` may still land after the rollback. */
  createBoard(board: ImportBoard & { name: string }, id: string): Promise<void>;
  /** Set once the board is made. */
  sortBoard(id: string, sort: ImportBoard["sort"]): Promise<void>;
  deleteBoard(id: string): Promise<void>;
  /** A top-level card, placed at once, in Focus when `place` is not a board. Takes its description, due date, look and size too. `id` is chosen by the caller, as for a board. */
  createCard(card: ImportCard, place: Exclude<Place, "unsorted">, id: string): Promise<void>;
  /** Takes a card made with no board off Focus, where the database puts it, so it is in Unsorted. */
  unsort(id: string): Promise<void>;
  addSubcard(parent: string, card: ImportCard): Promise<string>;
  /** A card inside another, once made: its description and due date. */
  describe(id: string, card: ImportCard): Promise<void>;
  attach(id: string, attachment: { name: string; url: string }): Promise<void>;
  setStatus(id: string, status: "in_progress" | "done"): Promise<void>;
  /** Everything inside it goes too. A card or board that is not there is already gone, which is not a failure. */
  deleteCard(id: string): Promise<void>;
};

export type Outcome =
  | { ok: true; board: string | null }
  | { ok: false; reason: "tooManyBoards" | "failed"; /** The undoing failed too, so some of it may be left. */ incomplete?: boolean };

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

async function fill(writer: Writer, id: string, card: ImportCard, root: boolean) {
  if (!root && (card.description !== null || card.dueDate !== null)) await writer.describe(id, card);
  for (const attachment of card.attachments) await writer.attach(id, attachment);
  for (const child of card.cards) await fill(writer, await writer.addSubcard(id, child), child, false);
  // Last, so a todo is never finished before the todos inside it.
  if (card.status !== "open") await writer.setStatus(id, card.status);
}

/**
 * Makes the plan's cards, and its boards first. Either all of it is made or none is: a failure part-way deletes what was made. The
 * boards are counted before anything is written. A board file or a file of everything makes its own boards; `into` is where a card
 * file's cards go.
 */
export async function writePlan(writer: Writer, plan: ImportPlan, into: Place = "unsorted"): Promise<Outcome> {
  const roots: string[] = [];
  const boards: string[] = [];
  try {
    const groups: { board: ImportBoard | null; cards: ImportCard[] }[] = plan.scope === "all"
      ? [...(plan.boards ?? []), { board: null, cards: plan.cards }]
      : [{ board: plan.board ?? null, cards: plan.cards }];
    const making = groups.filter((g) => g.board).length;
    const { names, count } = making ? await writer.boards() : { names: [], count: 0 };
    if (making && count + making > MAX_BOARDS - 1) return { ok: false, reason: "tooManyBoards" };
    const taken = [...names];
    let only: string | null = null;
    for (const group of groups) {
      let place: Place = into;
      if (group.board) {
        // Named before it is written, so a write whose answer is lost is still undone.
        const id = crypto.randomUUID();
        boards.push(id);
        const name = uniqueName(group.board.name, taken);
        taken.push(name);
        await writer.createBoard({ ...group.board, name }, id);
        await writer.sortBoard(id, group.board.sort);
        place = { board: id, shared: false };
        only = id;
      } else if (plan.scope === "all") place = "unsorted";
      for (const card of group.cards) {
        const id = crypto.randomUUID();
        roots.push(id);
        await writer.createCard(card, place === "unsorted" ? "focus" : place, id);
        if (place === "unsorted") await writer.unsort(id);
        await fill(writer, id, card, true);
      }
    }
    return { ok: true, board: plan.scope === "board" ? only : null };
  } catch (error) {
    console.error(`Import failed: ${error instanceof Error ? error.message : error}`);
    // A create that may still land could do so after it was deleted below, so the outcome cannot be called undone.
    let incomplete = (error as { uncertain?: boolean } | null)?.uncertain === true;
    for (const id of roots.reverse()) await writer.deleteCard(id).catch(() => { incomplete = true; });
    // A board goes after its cards, which it would otherwise leave behind in Unsorted.
    for (const id of boards.reverse()) await writer.deleteBoard(id).catch(() => { incomplete = true; });
    if (incomplete) console.error("Import could not be undone completely");
    return incomplete ? { ok: false, reason: "failed", incomplete } : { ok: false, reason: "failed" };
  }
}
