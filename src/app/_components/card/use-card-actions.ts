"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTrackedRouter } from "@/app/_components/saving/fetch-activity";
import type { Board } from "../../../lib/todos/boards";
import type { Kind } from "../../../lib/todos/kinds";
import type { Todo } from "../../../lib/todos/view";
import { useBackgroundSave } from "@/app/_components/saving/use-background-save";
import { pinScope, sendPin } from "../../../lib/form-operations/todo-pin-client";
import { sendStatus, statusScope } from "../../../lib/form-operations/todo-status-client";
import { departureScope, sendDepartureDestination, type Departure } from "../../../lib/form-operations/todo-departure-client";
import { boardCardScope, kindScope, moveBoardScope, sendBoardCard, sendKind, sendPlace } from "../../../lib/form-operations/todo-screen-client";
import { arrangeOrder } from "../../../lib/form-operations/board-arrange-client";
import { useOperationOwner, useOperations } from "@/app/_components/saving/operation-provider";
import type { usePendingNotes } from "./pending-notes";
import type { useOptimisticCard } from "./use-optimistic-card";

/** What can be done to the open card: pin, start, change kind, place on boards, delete or leave. Each shows at once and saves in the background. */
export function useCardActions({ todo, viewingBoard, boardId, pendingNotes, card, setError, setMode, mounted }: { todo: Todo; viewingBoard: string | null; boardId: string | null; pendingNotes: ReturnType<typeof usePendingNotes>; card: ReturnType<typeof useOptimisticCard>; setError: (error: string | undefined) => void; setMode: (mode: "view") => void; mounted: { current: boolean } }) {
  const t = useTranslations("todo");
  const boardT = useTranslations("boards");
  const formText = useTranslations("formOperations");
  const locale = useLocale();
  const router = useTrackedRouter();
  const save = useBackgroundSave();
  const operationOwner = useOperationOwner();
  const operations = useOperations();
  const { begin, latestAction, setOptimistic, setLandedMeta, startMetaRefresh } = card;
  // All note actions go as tracked saves, updating the UI at once so the screen stays responsive.
  const departing = operations.some((operation) => (operation.scope === departureScope("delete", todo.id) || operation.scope === departureScope("leave", todo.id)) && operation.status === "pending");
  const saveErrors = () => ({ authentication: formText("authenticationError"), rejected: t("error") });
  function failNotice(result: { status: string; error?: string }, revert?: () => void) {
    if (!mounted.current) return;
    if (result.status === "failed" || result.status === "unknown") {
      revert?.();
      setError(result.status === "failed" ? result.error : formText("unknown"));
    }
  }
  function togglePin() {
    const next = !todo.pinned;
    const attempt = begin("pinned");
    setOptimistic((cur) => ({ ...cur, pinned: next }));
    const errors = saveErrors();
    const scope = pinScope(todo.id);
    const op = save({
      scope,
      label: `${todo.title} · ${t(next ? "pin" : "unpin")}`,
      authenticationError: errors.authentication,
      order: arrangeOrder(viewingBoard ?? boardId),
      repeatable: true,
      refresh: false,
      send: (token) => sendPin(todo.id, next, viewingBoard, token, locale, errors),
      after: (result) => {
        if (result.status === "succeeded") {
          pendingNotes.landDirty(op.id, !operationOwner.getSnapshot().some((o) => o.scope === scope && o.status === "pending"));
          if (mounted.current && latestAction.current.pinned === attempt) setOptimistic((cur) => { const copy = { ...cur }; delete copy.pinned; return copy; });
          return;
        }
        pendingNotes.dropDirty(op.id);
        failNotice(result, () => {
          if (latestAction.current.pinned === attempt) setOptimistic((cur) => { const copy = { ...cur }; delete copy.pinned; return copy; });
        });
      },
    });
    pendingNotes.patch(todo.id, op.id, { pinned: next }, viewingBoard);
  }
  function startTodo() {
    setError(undefined);
    const attempt = begin("status");
    setOptimistic((cur) => ({ ...cur, status: "in_progress" }));
    const errors = saveErrors();
    save({
      scope: statusScope(todo.id),
      label: `${todo.title} · ${t("start")}`,
      authenticationError: errors.authentication,
      order: statusScope(todo.id),
      repeatable: true,
      refresh: false,
      send: (token) => sendStatus(todo.id, "in_progress", token, locale, errors),
      after: (result) => {
        if (result.status === "succeeded") {
          if (mounted.current && latestAction.current.status === attempt) setLandedMeta((cur) => ({ ...cur, status: attempt }));
          startMetaRefresh(() => router.refresh());
          return;
        }
        failNotice(result, () => {
          if (latestAction.current.status === attempt) setOptimistic((cur) => { const copy = { ...cur }; delete copy.status; return copy; });
        });
      },
    });
  }
  function changeKind(kind: Kind) {
    setError(undefined);
    setMode("view");
    const attempt = begin("kind");
    setOptimistic((cur) => ({ ...cur, kind }));
    const errors = saveErrors();
    const scope = kindScope(todo.id);
    const op = save({
      scope,
      label: `${todo.title} · ${t(kind === "note" ? "makeNote" : "makeTodo")}`,
      authenticationError: errors.authentication,
      order: scope,
      repeatable: true,
      refresh: false,
      send: (token) => sendKind(todo.id, kind, token, locale, errors),
      after: (result) => {
        if (result.status === "succeeded") {
          pendingNotes.landDirty(op.id, !operationOwner.getSnapshot().some((o) => o.scope === scope && o.status === "pending"));
          if (mounted.current && latestAction.current.kind === attempt) setOptimistic((cur) => { const copy = { ...cur }; delete copy.kind; return copy; });
          return;
        }
        pendingNotes.dropDirty(op.id);
        failNotice(result, () => {
          if (latestAction.current.kind === attempt) setOptimistic((cur) => { const copy = { ...cur }; delete copy.kind; return copy; });
        });
      },
    });
    pendingNotes.patch(todo.id, op.id, { kind });
  }
  // Puts the card on one of the viewer's boards (or Focus) or takes it off; it stays on the others.
  function placeOn(place: string, on: boolean) {
    setError(undefined);
    const key = `place:${place}`;
    const attempt = begin(key);
    setOptimistic((cur) => ({ ...cur, places: { ...cur.places, [place]: on } }));
    const errors = saveErrors();
    save({
      scope: moveBoardScope(todo.id, place),
      label: `${todo.title} · ${boardT("move")}`,
      authenticationError: errors.authentication,
      order: moveBoardScope(todo.id, place),
      repeatable: true,
      refresh: false,
      send: (token) => sendPlace(todo.id, on ? null : place, on ? place : null, token, locale, errors),
      after: (result) => {
        if (result.status === "succeeded") {
          if (mounted.current && latestAction.current[key] === attempt) setLandedMeta((cur) => ({ ...cur, [key]: attempt }));
          startMetaRefresh(() => router.refresh());
          return;
        }
        failNotice(result, () => {
          if (latestAction.current[key] === attempt) {
            setOptimistic((cur) => {
              if (!cur.places) return cur;
              const places = { ...cur.places };
              delete places[place];
              const copy = { ...cur };
              if (Object.keys(places).length) copy.places = places;
              else delete copy.places;
              return copy;
            });
          }
        });
      },
    });
  }
  function changeBoardCard(board: Board, action: "add" | "remove") {
    if (!board.id) { setError(t("error")); return; }
    const id = board.id;
    const on = action === "add";
    const key = `shared:${id}`;
    setError(undefined);
    const attempt = begin(key);
    setOptimistic((cur) => ({ ...cur, shared: { ...cur.shared, [id]: on } }));
    const errors = saveErrors();
    save({
      scope: boardCardScope(id, todo.id),
      label: `${todo.title} · ${boardT(on ? "addCard" : "removeCard")}`,
      authenticationError: errors.authentication,
      order: boardCardScope(id, todo.id),
      repeatable: on,
      refresh: false,
      send: (token) => sendBoardCard(id, todo.id, action, token, locale, errors),
      after: (result) => {
        if (result.status === "succeeded") {
          if (mounted.current && latestAction.current[key] === attempt) setLandedMeta((cur) => ({ ...cur, [key]: attempt }));
          startMetaRefresh(() => router.refresh());
          return;
        }
        failNotice(result, () => {
          if (latestAction.current[key] === attempt) {
            setOptimistic((cur) => {
              if (!cur.shared) return cur;
              const shared = { ...cur.shared };
              delete shared[id];
              const copy = { ...cur };
              if (Object.keys(shared).length) copy.shared = shared;
              else delete copy.shared;
              return copy;
            });
          }
        });
      },
    });
  }
  function departTodo(kind: Departure) {
    setError(undefined);
    setMode("view");
    const errors = saveErrors();
    save({
      scope: departureScope(kind, todo.id),
      label: `${todo.title} · ${t(kind === "delete" ? "deleteTodo" : "leaveTodo")}`,
      authenticationError: errors.authentication,
      repeatable: kind === "delete",
      send: (token) => sendDepartureDestination(kind, todo.id, token, locale, errors),
      after: (result) => {
        if (result.status === "succeeded" && mounted.current) router.push(result.value);
        else failNotice(result);
      },
    });
  }
  return { departing, togglePin, startTodo, changeKind, placeOn, changeBoardCard, departTodo };
}
