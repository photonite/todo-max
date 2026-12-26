import { activityName, type ActivityRow } from "@/lib/todos/activity";
import { hasDue, hasStatus } from "@/lib/todos/kinds";
import type { CommentRow } from "@/lib/todos/timeline";
import type { Person, Todo } from "@/lib/todos/view";
import type { ExportOptions } from "./options";
import type { PickedBoard } from "./board";
import { EXPORT_VERSION, type ExportBoard, type ExportCard, type ExportFile } from "./shape";

/** Comments and activity of the cards being exported, by card. Only what was asked for is there. */
export type Details = { comments: ReadonlyMap<string, CommentRow[]>; activity: ReadonlyMap<string, ActivityRow[]>; /** Who each invitation was to, by invitation, where the person may know. */ invitees: ReadonlyMap<string, string> };
export const NO_DETAILS: Details = { comments: new Map(), activity: new Map(), invitees: new Map() };
const NO_POSITIONS: ReadonlyMap<string, number> = new Map();

const who = (p: Person) => ({ id: p.id, name: p.name });

/** A card is cut off here so a loop in the data can never run on: cards go 10 levels deep. */
const DEPTH = 20;

/**
 * The cards inside one, oldest first as the card's own screen has them. With `ownOnly`, only the ones the person owns, at every level:
 * one inside a card of someone else goes under the nearest card of the person's above it, and stands alone when there is none.
 */
export function childrenOf(todos: readonly Todo[], ownOnly = false): (id: string) => Todo[] {
  const byParent = new Map<string, Todo[]>();
  const byId = new Map(todos.map((t) => [t.id, t]));
  const included = (t: Todo) => !ownOnly || t.role === "owner";
  for (const t of [...todos].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))) {
    if (!t.parentId || !included(t)) continue;
    let above = byId.get(t.parentId);
    for (let hops = 0; above && !included(above) && hops < DEPTH; hops++) above = above.parentId ? byId.get(above.parentId) : undefined;
    if (!above || !included(above)) continue;
    const siblings = byParent.get(above.id);
    if (siblings) siblings.push(t);
    else byParent.set(above.id, [t]);
  }
  return (id) => byParent.get(id) ?? [];
}

/** The ids of cards that will be in an export: the roots, and what is inside them unless sub-cards are off. */
export function idsIn(roots: readonly Todo[], children: (id: string) => Todo[], subcards: boolean): string[] {
  const ids: string[] = [];
  const walk = (t: Todo, depth: number) => {
    ids.push(t.id);
    if (subcards && depth < DEPTH) children(t.id).forEach((c) => walk(c, depth + 1));
  };
  roots.forEach((r) => walk(r, 0));
  return ids;
}

export function buildCard(todo: Todo, options: ExportOptions, children: (id: string) => Todo[], details: Details, positions: ReadonlyMap<string, number> = NO_POSITIONS, depth = 0): ExportCard {
  const card: ExportCard = {
    id: todo.id,
    kind: todo.kind,
    title: todo.title,
    description: todo.description,
    createdAt: todo.created_at,
    cards: options.subcards && depth < DEPTH ? children(todo.id).map((c) => buildCard(c, options, children, details, positions, depth + 1)) : [],
  };
  if (hasStatus(todo.kind) && todo.status) card.status = todo.status;
  if (hasDue(todo.kind) && todo.due_date) card.dueDate = todo.due_date;
  if (options.people) {
    const direct = new Set([todo.owner.id, ...todo.members.map((m) => m.id)]);
    // The same address can be invited on a card and on one above it, so invitations are told apart by their own id.
    const assigned = new Map(todo.invitees.map((i) => [i.id, i.assigned]));
    const own = new Set(todo.invites.map((i) => i.id));
    card.people = {
      owner: who(todo.owner),
      members: todo.members.map(who),
      inherited: todo.people.filter((p) => !direct.has(p.id)).map((p) => ({ ...who(p), via: todo.boardPeople.includes(p.id) ? "board" as const : "above" as const })),
      assignees: todo.assignees.map(who),
      invites: [
        ...todo.invites.map((i) => ({ email: i.email, declined: i.declined, assigned: assigned.get(i.id) ?? false })),
        ...todo.invitees.filter((i) => !own.has(i.id)).map((i) => ({ email: i.email, declined: false, assigned: i.assigned, inherited: true as const })),
      ],
    };
  }
  if (options.attachments) card.attachments = todo.attachments.map((a) => ({ name: a.name, url: a.url }));
  if (options.comments) {
    card.comments = (details.comments.get(todo.id) ?? [])
      .filter((c) => !c.deleted_at && c.body !== null)
      .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id - b.id)
      .map((c) => ({ author: c.author_name, body: c.body as string, at: c.created_at, editedAt: c.edited_at }));
  }
  if (options.activity) {
    card.activity = [...(details.activity.get(todo.id) ?? [])]
      .sort((a, b) => a.id - b.id)
      .map((a) => ({
        kind: a.kind, actor: activityName(a.actor_name) ?? null, actorId: a.actor_id, subject: activityName(a.subject_name) ?? null, subjectId: a.subject_id,
        previous: a.previous, next: a.next, invitee: (a.invite_id && activityName(details.invitees.get(a.invite_id))) || null, at: a.created_at,
      }));
  }
  if (options.arrangement) {
    card.arrangement = { color: todo.color, paper: todo.paper, pinned: todo.pinned, frame: todo.frame, size: todo.size, ...(positions.has(todo.id) && { position: positions.get(todo.id) }) };
  }
  return card;
}

export function exportCard(todos: readonly Todo[], id: string, options: ExportOptions, details: Details, now: Date, positions: ReadonlyMap<string, number> = NO_POSITIONS): ExportFile | null {
  const root = todos.find((t) => t.id === id);
  if (!root) return null;
  return { version: EXPORT_VERSION, exportedAt: now.toISOString(), scope: "card", cards: [buildCard(root, options, childrenOf(todos), details, positions)] };
}

export function exportBoardFile(board: ExportBoard, roots: readonly Todo[], todos: readonly Todo[], options: ExportOptions, details: Details, positions: ReadonlyMap<string, number>, now: Date): ExportFile {
  const children = childrenOf(todos, !options.shared);
  return { version: EXPORT_VERSION, exportedAt: now.toISOString(), scope: "board", board, cards: roots.map((r) => buildCard(r, options, children, details, positions)) };
}

/** Everything: each board with its cards, and the cards in Unsorted. */
export function exportEverything(picked: { boards: readonly PickedBoard[]; unsorted: PickedBoard }, options: ExportOptions, details: Details, now: Date): ExportFile {
  const part = (p: PickedBoard) => exportBoardFile(p.board, p.roots, p.todos, options, details, p.positions, now);
  return { version: EXPORT_VERSION, exportedAt: now.toISOString(), scope: "all", boards: picked.boards.map((p) => ({ board: p.board, cards: part(p).cards })), cards: part(picked.unsorted).cards };
}
