import { BOARD_NAME_MAX, MAX_BOARDS, nameLength, normalizeName } from "@/lib/todos/boards";
import type { ImportBoard, ImportCard, ImportPlan } from "./parse";

/** What import needs from the database: each is a write the app already makes for a person, so nothing is made that one could not make. */
export type Writer = {
  /** The names a new board must not take (the person's boards and the default one) and how many boards of their own they have. */
  boards(): Promise<{ names: string[]; count: number }>;
  /** `id` is chosen by the caller, so a board whose answer was lost can still be deleted. */
  createBoard(board: ImportBoard & { name: string }, id: string): Promise<void>;
  /** Set once the board is made. */
  sortBoard(id: string, sort: ImportBoard["sort"]): Promise<void>;
  deleteBoard(id: string): Promise<void>;
  /** A top-level card, in Unsorted when `board` is null. Takes its description, due date, look and size at once. `id` is chosen by the caller, as for a board. */
  createCard(card: ImportCard, board: string | null, id: string): Promise<void>;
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
 * Makes the plan's cards, and its board first when it has one. Either all of it is made or none is: a failure part-way deletes
 * what was made. The board is checked before anything is written.
 */
export async function writePlan(writer: Writer, plan: ImportPlan): Promise<Outcome> {
  const roots: string[] = [];
  let board: string | null = null;
  try {
    if (plan.board) {
      const { names, count } = await writer.boards();
      if (count >= MAX_BOARDS - 1) return { ok: false, reason: "tooManyBoards" };
      // Named before it is written, so a write whose answer is lost is still undone.
      board = crypto.randomUUID();
      await writer.createBoard({ ...plan.board, name: uniqueName(plan.board.name, names) }, board);
      await writer.sortBoard(board, plan.board.sort);
    }
    for (const card of plan.cards) {
      const id = crypto.randomUUID();
      roots.push(id);
      await writer.createCard(card, board, id);
      if (board === null) await writer.unsort(id);
      await fill(writer, id, card, true);
    }
    return { ok: true, board };
  } catch (error) {
    console.error(`Import failed: ${error instanceof Error ? error.message : error}`);
    let incomplete = false;
    for (const id of roots.reverse()) await writer.deleteCard(id).catch(() => { incomplete = true; });
    // A board goes after its cards, which it would otherwise leave behind in Unsorted.
    if (board) await writer.deleteBoard(board).catch(() => { incomplete = true; });
    if (incomplete) console.error("Import could not be undone completely");
    return incomplete ? { ok: false, reason: "failed", incomplete } : { ok: false, reason: "failed" };
  }
}
