import type { CardOutcome } from "./boards";

/** What the bar can do to the selected cards. */
export type BatchAction = "move" | "add" | "takeOff" | "delete";
/** What the bar knows of a selected card: whether it is the person's own and whether it is a subtask. */
export type SelectedCard = { id: string; title: string; owned: boolean; subtask: boolean };
/** The board in view: its place ("focus", a board id, or null for Unsorted), whether it is shared and whether the person manages it. */
export type Here = { place: string | null; shared: boolean; manages: boolean };

/** Why a card is left out of an action, before it is sent. The server decides in the end; this is what the confirmation warns of. */
export type SkipReason = "notYours" | "subtask";

/**
 * The cards an action will leave alone, and why. A subtask follows its parent's boards. A card is taken off a shared board only
 * by its owner or by someone who manages the board. Delete has no skips: what is not the person's own is left instead.
 */
export function expectedSkips(cards: readonly SelectedCard[], action: BatchAction, here: Here): Map<string, SkipReason> {
  const skips = new Map<string, SkipReason>();
  if (action === "delete") return skips;
  for (const card of cards) {
    if (card.subtask) skips.set(card.id, "subtask");
    else if (action !== "add" && here.shared && !here.manages && !card.owned) skips.set(card.id, "notYours");
  }
  return skips;
}

/** One placement call: cards taken off `from` and put on `to`. */
export type Step = { ids: string[]; from: string | null; to: string | null };

/** The calls that put back what a placement changed: each card goes back exactly as far as it went, and no further. */
export function undoSteps(cards: readonly CardOutcome[], from: string | null, to: string | null): Step[] {
  const both = cards.filter((c) => c.tookOff && c.putOn).map((c) => c.id);
  const onlyOn = cards.filter((c) => !c.tookOff && c.putOn).map((c) => c.id);
  const onlyOff = cards.filter((c) => c.tookOff && !c.putOn).map((c) => c.id);
  return [
    { ids: both, from: to, to: from },
    { ids: onlyOn, from: to, to: null },
    { ids: onlyOff, from: null, to: from },
  ].filter((step) => step.ids.length > 0);
}

/** Select mode on one board: whether it is on and which cards are chosen. It never carries over to another board. */
export type Selection = { board: string | null; selecting: boolean; selected: readonly string[] };
export type SelectionEvent =
  | { type: "start"; id?: string }
  | { type: "stop" }
  | { type: "toggle"; id: string }
  | { type: "set"; ids: readonly string[] }
  | { type: "board"; board: string | null };

export function selectionReducer(state: Selection, event: SelectionEvent): Selection {
  switch (event.type) {
    case "start": return { ...state, selecting: true, selected: event.id ? [event.id] : [] };
    case "stop": return { ...state, selecting: false, selected: [] };
    case "toggle": {
      if (!state.selected.includes(event.id)) return { ...state, selected: [...state.selected, event.id] };
      const selected = state.selected.filter((id) => id !== event.id);
      // Unselecting the last card ends select mode, as the toggle would.
      return { ...state, selecting: selected.length > 0, selected };
    }
    case "set": return { ...state, selected: [...event.ids] };
    case "board": return event.board === state.board ? state : { board: event.board, selecting: false, selected: [] };
  }
}
