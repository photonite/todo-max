import { activityName, type ActivityRow } from "@/lib/todos/activity";
import { hasDue, hasStatus } from "@/lib/todos/kinds";
import type { CommentRow } from "@/lib/todos/timeline";
import type { Person, Todo } from "@/lib/todos/view";
import type { ExportOptions } from "./options";
import { EXPORT_VERSION, type ExportBoard, type ExportCard, type ExportFile } from "./shape";

/** Comments and activity of the cards being exported, by card. Only what was asked for is there. */
export type Details = { comments: ReadonlyMap<string, CommentRow[]>; activity: ReadonlyMap<string, ActivityRow[]> };
export const NO_DETAILS: Details = { comments: new Map(), activity: new Map() };

const who = (p: Person) => ({ id: p.id, name: p.name });

/** A card is cut off here so a loop in the data can never run on: cards go 10 levels deep. */
const DEPTH = 20;

/** The cards inside one, oldest first as the card's own screen has them. With `ownOnly`, only the ones the person owns, at every level. */
export function childrenOf(todos: readonly Todo[], ownOnly = false): (id: string) => Todo[] {
  const byParent = new Map<string, Todo[]>();
  for (const t of [...todos].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))) {
    if (!t.parentId || (ownOnly && t.role !== "owner")) continue;
    const siblings = byParent.get(t.parentId);
    if (siblings) siblings.push(t);
    else byParent.set(t.parentId, [t]);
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

export function buildCard(todo: Todo, options: ExportOptions, children: (id: string) => Todo[], details: Details, position?: number, depth = 0): ExportCard {
  const card: ExportCard = {
    id: todo.id,
    kind: todo.kind,
    title: todo.title,
    description: todo.description,
    createdAt: todo.created_at,
    cards: options.subcards && depth < DEPTH ? children(todo.id).map((c) => buildCard(c, options, children, details, undefined, depth + 1)) : [],
  };
  if (hasStatus(todo.kind) && todo.status) card.status = todo.status;
  if (hasDue(todo.kind) && todo.due_date) card.dueDate = todo.due_date;
  if (options.people) {
    const direct = new Set([todo.owner.id, ...todo.members.map((m) => m.id)]);
    const assigned = new Map(todo.invitees.map((i) => [i.email, i.assigned]));
    const own = new Set(todo.invites.map((i) => i.email));
    card.people = {
      owner: who(todo.owner),
      members: todo.members.map(who),
      inherited: todo.people.filter((p) => !direct.has(p.id)).map((p) => ({ ...who(p), via: todo.boardPeople.includes(p.id) ? "board" as const : "above" as const })),
      assignees: todo.assignees.map(who),
      invites: [
        ...todo.invites.map((i) => ({ email: i.email, declined: i.declined, assigned: assigned.get(i.email) ?? false })),
        ...todo.invitees.filter((i) => !own.has(i.email)).map((i) => ({ email: i.email, declined: false, assigned: i.assigned, inherited: true as const })),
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
        previous: a.previous, next: a.next, at: a.created_at,
      }));
  }
  if (options.arrangement) {
    card.arrangement = { color: todo.color, paper: todo.paper, pinned: todo.pinned, frame: todo.frame, size: todo.size, ...(position !== undefined && { position }) };
  }
  return card;
}

export function exportCard(todos: readonly Todo[], id: string, options: ExportOptions, details: Details, now: Date): ExportFile | null {
  const root = todos.find((t) => t.id === id);
  if (!root) return null;
  return { version: EXPORT_VERSION, exportedAt: now.toISOString(), scope: "card", cards: [buildCard(root, options, childrenOf(todos), details)] };
}

export function exportBoardFile(board: ExportBoard, roots: readonly Todo[], todos: readonly Todo[], options: ExportOptions, details: Details, positions: ReadonlyMap<string, number>, now: Date): ExportFile {
  const children = childrenOf(todos, !options.shared);
  return { version: EXPORT_VERSION, exportedAt: now.toISOString(), scope: "board", board, cards: roots.map((r) => buildCard(r, options, children, details, positions.get(r.id))) };
}
