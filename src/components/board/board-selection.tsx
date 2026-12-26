"use client";

import { useLocale, useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { directionOf } from "@/i18n/locales";
import { boardForCards, type MadeBoard } from "@/lib/form-operations/card-choice-client";
import { placeCardsOrder, sendPlaceCards } from "@/lib/form-operations/place-cards-client";
import type { CardOutcome } from "@/lib/todos/boards";
import { expectedSkips, selectionReducer, undoSteps, type BatchAction, type Here, type SelectedCard, type SkipReason } from "@/lib/todos/selection";
import { UNDO_MS, useBoardDeletion } from "./board-deletion";
import { BoardChoice } from "./board-choice";
import { BarGlyph } from "@/components/glyph/bar";
import { iconButton, quiet, smallIconButton } from "@/components/ui/buttons";
import { inlineField } from "@/components/ui/form-field-styles";
import { CancelGlyph, CheckGlyph, PlusGlyph } from "@/components/ui/glyphs";
import { Icon } from "@/components/ui/icon";
import { useBackgroundSave } from "@/components/saving/use-background-save";
import { menuHeading } from "@/components/ui/class-names";
import { useHiddenNotes } from "./filters";

type Toast = { text: string; undo?: () => void };
type Value = {
  selecting: boolean;
  selected: ReadonlySet<string>;
  start: (id?: string) => void;
  stop: () => void;
  toggle: (id: string) => void;
  set: (ids: readonly string[]) => void;
  /** Cards already moved off the board in view, while their move is saved. */
  hidden: ReadonlySet<string>;
  hide: (ids: readonly string[]) => void;
  show: (ids: readonly string[]) => void;
  say: (toast: Toast) => void;
};

const Context = createContext<Value>({
  selecting: false, selected: new Set(), start: () => {}, stop: () => {}, toggle: () => {}, set: () => {},
  hidden: new Set(), hide: () => {}, show: () => {}, say: () => {},
});
export const useBoardSelection = () => useContext(Context);

/** Select mode for the board in view. Switching to another board ends it, so a selection never carries over. */
export function BoardSelectionProvider({ board, children }: { board: string | null; children: React.ReactNode }) {
  const t = useTranslations("board");
  const locale = useLocale();
  const [state, dispatch] = useReducer(selectionReducer, { board, selecting: false, selected: [] });
  const [hidden, setHidden] = useState<{ board: string | null; ids: ReadonlySet<string> }>({ board, ids: new Set() });
  const [toast, setToast] = useState<Toast | null>(null);
  if (state.board !== board) dispatch({ type: "board", board });
  if (hidden.board !== board) setHidden({ board, ids: new Set() });

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const start = useCallback((id?: string) => dispatch({ type: "start", id }), []);
  const stop = useCallback(() => dispatch({ type: "stop" }), []);
  const toggle = useCallback((id: string) => dispatch({ type: "toggle", id }), []);
  const set = useCallback((ids: readonly string[]) => dispatch({ type: "set", ids }), []);
  const hide = useCallback((ids: readonly string[]) => setHidden((h) => ({ ...h, ids: new Set([...h.ids, ...ids]) })), []);
  const show = useCallback((ids: readonly string[]) => setHidden((h) => ({ ...h, ids: new Set([...h.ids].filter((id) => !ids.includes(id))) })), []);
  const selected = useMemo(() => new Set(state.selected), [state.selected]);
  const value = useMemo(() => ({ selecting: state.selecting, selected, start, stop, toggle, set, hidden: hidden.ids, hide, show, say: setToast }), [state.selecting, selected, start, stop, toggle, set, hidden.ids, hide, show]);

  return (
    <Context.Provider value={value}>
      {children}
      {toast && (
        <div role="status" dir={directionOf(locale)} data-testid="selection-toast" className="fixed inset-x-3 bottom-5 z-50 mx-auto flex min-h-12 w-fit max-w-md items-center gap-2 rounded-xl bg-foreground py-1 pe-1 ps-4 text-sm text-background shadow-lg">
          <span className="min-w-0">{toast.text}</span>
          {toast.undo && <button type="button" data-testid="selection-undo" onClick={() => { setToast(null); toast.undo!(); }} className={`${quiet} !min-h-11 underline`}>{t("undo")}</button>}
          <button type="button" onClick={() => setToast(null)} aria-label={t("dismiss")} data-tooltip={t("dismiss")} className={smallIconButton}>✕</button>
        </div>
      )}
    </Context.Provider>
  );
}

/** The header's switch for select mode. */
/** A pointing hand tapping inside a selection's corner marks: the header's thin outline, and no checkbox to mistake for a todo's. */
export const SelectHand = () => (
  <svg aria-hidden className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M13 16.4V9.8a1.3 1.3 0 0 1 2.6 0v3.6M15.6 13.4a1.3 1.3 0 0 1 2.6 0v.6M18.2 14a1.2 1.2 0 0 1 2.4 0v2.2a4.8 4.8 0 0 1-4.8 4.8h-.6a4.6 4.6 0 0 1-3.5-1.6l-2.4-2.8a1.2 1.2 0 0 1 1.8-1.6L13 16.4M3.5 7V5.5a2 2 0 0 1 2-2H7M13.5 3.5H15a2 2 0 0 1 2 2V7M3.5 9.5V11a2 2 0 0 0 2 2H7"/></svg>
);

export function SelectToggle() {
  const t = useTranslations("selection");
  const { selecting, start, stop } = useBoardSelection();
  return (
    <button type="button" data-testid="select-toggle" aria-pressed={selecting} aria-label={t(selecting ? "stop" : "start")} data-tooltip={t(selecting ? "stop" : "start")} onClick={() => (selecting ? stop() : start())} className={`${iconButton} ${selecting ? "before:!bg-foreground/15" : ""}`}>
      <SelectHand />
    </button>
  );
}

/** A board the selected cards can be put on: `place` is "focus" or its id. */
export type Target = { place: string; name: string; color: string; shared: boolean };
type Pending = { action: BatchAction; target: string | null; name?: string; skips: Map<string, SkipReason> };

/**
 * The bar shown in select mode: how many cards are chosen, choosing all those shown or none, and what to do with them.
 * On Unsorted there is nothing to take the cards off, so Move and Take off are not offered and Add puts them on a board.
 */
export function SelectionBar({ here, cards, targets, canCreate }: { here: Here; cards: SelectedCard[]; targets: Target[]; canCreate: boolean }) {
  const t = useTranslations("selection");
  const operationsText = useTranslations("formOperations");
  const locale = useLocale();
  const selection = useBoardSelection();
  const deletion = useBoardDeletion();
  const save = useBackgroundSave();
  const [picking, setPicking] = useState<"move" | "add" | null>(null);
  const [naming, setNaming] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  // The board made for the cards, so a retry after an unsure answer does not make a second one.
  const [made] = useState<MadeBoard>(() => ({ current: null }));
  const { selecting, selected, stop } = selection;
  const unsorted = here.place === null;
  const chosen = cards.filter((c) => selected.has(c.id));
  // Selected cards stay selected while the search or the filters hide them, and the bar and the question say how many.
  const hiddenNotes = useHiddenNotes();
  const offView = chosen.filter((c) => hiddenNotes.has(c.id)).length;
  // Ending select mode, by any button, closes the boards list and the question, so the next time starts closed.
  const [wasSelecting, setWasSelecting] = useState(selecting);
  if (wasSelecting !== selecting) {
    setWasSelecting(selecting);
    if (!selecting) { setPicking(null); setNaming(null); setPending(null); }
  }

  // Escape closes what is open in the bar first, and then ends select mode.
  useEffect(() => {
    if (!selecting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (pending || picking) { setPending(null); setPicking(null); setNaming(null); } else stop();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selecting, pending, picking, stop]);

  if (!selecting) return null;

  const errors = { authentication: operationsText("authenticationError"), rejected: t("failed") };
  const toastFor = (action: BatchAction, results: CardOutcome[]) => {
    const changed = results.filter((r) => r.outcome !== "skipped").length;
    const skipped = results.length - changed;
    return [t(`did.${action}`, { count: changed }), skipped ? t("skipped", { count: skipped }) : ""].filter(Boolean).join(" · ");
  };

  const place = (ids: string[], from: string | null, to: string | null, name: string | undefined, action: BatchAction) => {
    // The cards leave the board in view at once; the ones the server leaves here come back.
    const leaving = from === here.place || unsorted;
    if (leaving) selection.hide(ids);
    let placedOn = to;
    let results: CardOutcome[] = [];
    save({
      scope: `place-cards:${here.place ?? "unsorted"}`,
      label: t(`doing.${action}`, { count: ids.length }),
      authenticationError: errors.authentication,
      order: placeCardsOrder,
      send: async (token) => {
        if (to !== null && name !== undefined) {
          const board = await boardForCards({ choice: "board", board: "new", name }, token, locale, errors, made);
          if (board.status !== "succeeded") return board;
          placedOn = board.value;
        }
        const sent = await sendPlaceCards(ids, from, placedOn, token, locale, errors);
        if (sent.status === "succeeded") results = sent.value;
        return sent;
      },
      after: (result) => {
        if (result.status !== "succeeded") { if (leaving) selection.show(ids); return; }
        if (leaving) selection.show(results.filter((r) => (from !== null ? !r.tookOff : r.outcome === "skipped")).map((r) => r.id));
        // Once the board has refreshed without them, the moved cards need no hiding, so one put back here later shows again.
        if (leaving) setTimeout(() => selection.show(ids), UNDO_MS);
        const steps = undoSteps(results, from, placedOn);
        selection.say({
          text: toastFor(action, results),
          undo: steps.length ? () => {
            // The cards come back onto the board in view as the board refreshes after the undo.
            selection.show(steps.flatMap((step) => step.ids));
            for (const step of steps) {
              save({ scope: `place-cards:${here.place ?? "unsorted"}`, label: t("undoing"), authenticationError: errors.authentication, order: placeCardsOrder, send: (token) => sendPlaceCards(step.ids, step.from, step.to, token, locale, errors) });
            }
          } : undefined,
        });
      },
    });
  };

  const go = ({ action, target, name, skips }: Pending) => {
    setPending(null);
    setPicking(null);
    setNaming(null);
    const acting = chosen.filter((c) => !skips.has(c.id));
    stop();
    if (!acting.length) return;
    if (action === "delete") return deletion.removeMany(acting.map((c) => ({ id: c.id, title: c.title, kind: c.owned ? "delete" : "leave" })));
    const ids = acting.map((c) => c.id);
    if (action === "takeOff") return place(ids, here.place, null, undefined, action);
    place(ids, action === "move" ? here.place : null, target, name, action);
  };

  // Any other button in the bar closes the boards list and the question that is open.
  const close = () => { setPending(null); setPicking(null); setNaming(null); };

  // Delete and Take off always ask once; the rest ask only when some cards will be left alone.
  const ask = (action: BatchAction, target: string | null = null, name?: string) => {
    const next = { action, target, name, skips: expectedSkips(chosen, action, here) };
    close();
    if (action === "delete" || action === "takeOff" || next.skips.size || offView) setPending(next); else go(next);
  };

  const shownIds = () => [...document.querySelectorAll<HTMLElement>('[data-testid="todo"][data-id]')].filter((li) => li.offsetHeight > 0).map((li) => li.dataset.id!);
  const none = chosen.length === 0;
  const acting = pending ? chosen.filter((c) => !pending.skips.has(c.id)) : [];
  const reasons = pending ? [...new Set(pending.skips.values())] : [];
  const actionButton = (action: BatchAction, glyph: React.ReactNode, onClick: () => void, pressed?: boolean) => (
    <button type="button" data-testid={`selection-${action}`} disabled={none} aria-label={t(`act.${action}`)} data-tooltip={t(`act.${action}`)} aria-expanded={pressed} onClick={onClick} className={`${iconButton} ${pressed ? "before:!bg-foreground/15" : ""}`}>{glyph}</button>
  );

  return (
    <div dir={directionOf(locale)} data-testid="selection-bar" role="toolbar" aria-label={t("bar")} className="fixed inset-x-3 bottom-5 z-40 mx-auto flex w-fit max-w-[calc(100vw-1.5rem)] flex-col gap-1 rounded-2xl bg-[light-dark(#fff,var(--background))] p-1.5 text-[light-dark(#2b2b2b,var(--foreground))] shadow-xl ring-1 ring-foreground/15">
      {picking && (
        <div data-testid="selection-targets" className="flex max-h-[50dvh] flex-col overflow-y-auto p-1">
          <p className={menuHeading}>{t(picking === "move" ? "moveTo" : "addTo")}</p>
          {targets.map((b) => (
            <BoardChoice key={b.place} color={b.color} name={b.name} data-testid="selection-target" onClick={() => ask(picking, b.place)} />
          ))}
          {canCreate && (naming === null ? (
            <BoardChoice color="yellow" name={t("newBoard")} data-testid="selection-new-board" onClick={() => setNaming("")} end={<PlusGlyph className="size-4" />} />
          ) : (
            <form className="flex items-center gap-1 px-1" onSubmit={(e) => { e.preventDefault(); if (naming.trim()) ask(picking, "new", naming.trim()); }}>
              <input autoFocus data-testid="selection-new-name" aria-label={t("newBoardName")} placeholder={t("newBoardName")} maxLength={40} value={naming} onChange={(e) => setNaming(e.target.value)} className={`${inlineField} min-h-11 min-w-0 flex-1 font-hand`} />
              <button type="submit" disabled={!naming.trim()} aria-label={t("create")} data-tooltip={t("create")} className={smallIconButton}><CheckGlyph className="size-5" /></button>
            </form>
          ))}
        </div>
      )}
      {pending && (
        <div role="alertdialog" aria-label={t("confirm")} data-testid="selection-confirm" className="flex flex-col gap-1 px-2 py-1 text-sm">
          {pending.action === "delete" && (
            <p data-testid="selection-confirm-split">{[
              acting.some((c) => c.owned) && t("willDelete", { count: acting.filter((c) => c.owned).length }),
              acting.some((c) => !c.owned) && t("willLeave", { count: acting.filter((c) => !c.owned).length }),
            ].filter(Boolean).join(" · ")}</p>
          )}
          {pending.action === "takeOff" && acting.length > 0 && <p data-testid="selection-confirm-takeOff">{t("willTakeOff", { count: acting.length })}</p>}
          {offView > 0 && <p data-testid="selection-confirm-hidden" className="flex items-center gap-1.5"><HiddenGlyph />{t("includesHidden", { count: offView })}</p>}
          {reasons.map((reason) => (
            <p key={reason} role="alert" data-testid="selection-warning" className="flex items-center gap-1.5"><Icon e="⚠️" />{t(`skip.${reason}`, { count: [...pending.skips.values()].filter((r) => r === reason).length })}</p>
          ))}
          <div className="flex items-center justify-end gap-1">
            {acting.length > 0 && (
              <button type="button" autoFocus data-testid="selection-go" aria-label={t(`go.${pending.action}`, { count: acting.length })} data-tooltip={t(`go.${pending.action}`, { count: acting.length })} onClick={() => go(pending)} className={`${quiet} !min-h-11 gap-1 tabular-nums ${pending.action === "delete" ? "bg-[#f6a6a1] text-[#2b2b2b] hover:!bg-[#f2918b]" : "bg-foreground/10"}`}>
                {pending.action === "delete" ? <Icon e="🗑️" /> : <BarGlyph name={pending.action} className="size-5" />}
                {acting.length}
              </button>
            )}
            <button type="button" data-testid="selection-cancel" aria-label={t("cancel")} data-tooltip={t("cancel")} onClick={() => setPending(null)} className={smallIconButton}><CancelGlyph className="size-5" /></button>
          </div>
        </div>
      )}
      <div className="flex items-center gap-0.5">
        <span data-testid="selection-count" aria-live="polite" className="min-w-14 px-2 text-center font-hand text-base tabular-nums">{t("count", { count: chosen.length })}</span>
        {offView > 0 && (
          <span data-testid="selection-hidden" role="note" aria-label={t("hidden", { count: offView })} data-tooltip={t("hidden", { count: offView })} className="flex items-center gap-0.5 pe-1 font-hand text-base tabular-nums opacity-75">
            <HiddenGlyph />{offView}
          </span>
        )}
        <button type="button" data-testid="selection-all" aria-label={t("all")} data-tooltip={t("all")} onClick={() => { close(); selection.set([...new Set([...chosen.filter((c) => hiddenNotes.has(c.id)).map((c) => c.id), ...shownIds()])]); }} className={smallIconButton}><BarGlyph name="all" /></button>
        <button type="button" data-testid="selection-clear" aria-label={t("clear")} data-tooltip={t("clear")} onClick={stop} className={smallIconButton}><BarGlyph name="clear" /></button>
        <span aria-hidden className="mx-1 h-6 w-px bg-foreground/15" />
        {!unsorted && actionButton("move", <BarGlyph name="move" />, () => { setPending(null); setNaming(null); setPicking(picking === "move" ? null : "move"); }, picking === "move")}
        {actionButton("add", <BarGlyph name="add" />, () => { setPending(null); setNaming(null); setPicking(picking === "add" ? null : "add"); }, picking === "add")}
        {!unsorted && actionButton("takeOff", <BarGlyph name="takeOff" />, () => ask("takeOff"))}
        {actionButton("delete", <Icon e="🗑️" />, () => ask("delete"))}
      </div>
    </div>
  );
}

/** An eye with a line through it: selected, but hidden by the search or the filters. */
function HiddenGlyph() {
  return <svg aria-hidden className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 12c2-3.6 5-5.5 8.5-5.5s6.5 1.9 8.5 5.5c-2 3.6-5 5.5-8.5 5.5S5.5 15.6 3.5 12z"/><circle cx="12" cy="12" r="2.4"/><path d="M4.5 19.5 19.5 4.5"/></svg>;
}
