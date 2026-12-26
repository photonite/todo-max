import type { Kind } from "@/lib/todos/kinds";

/** The shape of a JSON export changes only with this number. */
export const EXPORT_VERSION = 1;

export type Who = { id: string; name: string };

/**
 * A card as exported. What a person turned off is not in it at all, not empty, and a note has no status and no due date, as on the screen.
 * Title, kind, description, status, due date and the cards inside are always there.
 */
export type ExportCard = {
  id: string;
  kind: Kind;
  title: string;
  description: string | null;
  status?: string;
  dueDate?: string;
  createdAt: string;
  /** Members are on this card; inherited are on it through the card above or a shared board. Invites to a card above are inherited too. */
  people?: { owner: Who; members: Who[]; inherited: (Who & { via: "board" | "above" })[]; assignees: Who[]; invites: { email: string; declined: boolean; assigned: boolean; inherited?: true }[] };
  attachments?: { name: string; url: string }[];
  comments?: { author: string; body: string; at: string; editedAt: string | null }[];
  activity?: { kind: string; actor: string | null; actorId: string | null; subject: string | null; subjectId: string | null; previous: string | null; next: string | null; invitee: string | null; at: string }[];
  arrangement?: { color: string; paper: string; pinned: boolean; frame: string | null; size: string | null; position?: number };
  /** In the order they are shown: the cards of a board as the board has them, the cards inside one oldest first. */
  cards: ExportCard[];
};

export type ExportBoard = { id: string | null; name: string; color: string; sort: string; surface: string; tint: string };

export type ExportFile = {
  version: typeof EXPORT_VERSION;
  exportedAt: string;
  scope: "card" | "board" | "all";
  board?: ExportBoard;
  /** Of everything: each board with its cards. The default board is one of them, and `cards` are those in Unsorted. */
  boards?: { board: ExportBoard; cards: ExportCard[] }[];
  cards: ExportCard[];
};
