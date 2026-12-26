"use client";

import { useRef, useState, useTransition } from "react";
import type { Kind } from "../../../lib/todos/kinds";
import type { Todo } from "../../../lib/todos/view";
import type { usePendingNotes } from "./pending-notes";

/** What the open card shows before the server has caught up: its edits, pin, status, kind and places. */
export function useOptimisticCard({ baseTodo, placeIds, sharedIds, dirty }: { baseTodo: Todo; placeIds: string[]; sharedIds: string[]; dirty: ReturnType<ReturnType<typeof usePendingNotes>["dirtyOf"]> }) {
  // Optimistic note state (edit, pin, start, kind, board moves) shows at once and clears when the server catches up or a save fails.
  const [edited, setEdited] = useState<{ title: string; description: string; due_date: string | null } | null>(null);
  const [optimistic, setOptimistic] = useState<{ pinned?: boolean; status?: Todo["status"]; kind?: Kind; places?: Record<string, boolean>; shared?: Record<string, boolean> }>({});
  const attemptSeq = useRef(0);
  const latestAction = useRef<Record<string, number>>({});
  const [landedMeta, setLandedMeta] = useState<Record<string, number>>({});
  const [metaRefreshing, startMetaRefresh] = useTransition();
  const [wasMetaRefreshing, setWasMetaRefreshing] = useState(false);
  if (wasMetaRefreshing !== metaRefreshing) {
    setWasMetaRefreshing(metaRefreshing);
    if (!metaRefreshing && Object.keys(landedMeta).length > 0) {
      const done = landedMeta;
      setLandedMeta({});
      setOptimistic((cur) => {
        let changed = false;
        const next = { ...cur };
        if (done.status && latestAction.current.status === done.status && next.status !== undefined) { delete next.status; changed = true; }
        if (next.places) {
          const places = { ...next.places };
          let placesChanged = false;
          for (const id of Object.keys(places)) {
            const key = `place:${id}`;
            if (done[key] && latestAction.current[key] === done[key]) { delete places[id]; placesChanged = true; }
          }
          if (placesChanged) {
            changed = true;
            if (Object.keys(places).length) next.places = places;
            else delete next.places;
          }
        }
        if (next.shared) {
          const shared = { ...next.shared };
          let sharedChanged = false;
          for (const id of Object.keys(shared)) {
            const key = `shared:${id}`;
            if (done[key] && latestAction.current[key] === done[key]) { delete shared[id]; sharedChanged = true; }
          }
          if (sharedChanged) {
            changed = true;
            if (Object.keys(shared).length) next.shared = shared;
            else delete next.shared;
          }
        }
        return changed ? next : cur;
      });
    }
  }
  const [seen, setSeen] = useState(`${baseTodo.title}\n${baseTodo.description}\n${baseTodo.due_date}\n${baseTodo.descriptionVersion}`);
  const now = `${baseTodo.title}\n${baseTodo.description}\n${baseTodo.due_date}\n${baseTodo.descriptionVersion}`;
  if (seen !== now) {
    setSeen(now);
    if (edited) setEdited(null);
  }
  const metaKey = `${baseTodo.pinned}|${baseTodo.status}|${baseTodo.kind}|${placeIds.join(",")}|${sharedIds.join(",")}`;
  const [seenMeta, setSeenMeta] = useState(metaKey);
  if (seenMeta !== metaKey) {
    const prevStatus = seenMeta.split("|")[1];
    setSeenMeta(metaKey);
    const next = { ...optimistic };
    if (next.pinned === baseTodo.pinned) delete next.pinned;
    if (next.status !== undefined && baseTodo.status !== prevStatus) delete next.status;
    if (next.kind === baseTodo.kind) delete next.kind;
    if (next.places) {
      const remaining: Record<string, boolean> = {};
      for (const [id, on] of Object.entries(next.places)) if (placeIds.includes(id) !== on) remaining[id] = on;
      if (Object.keys(remaining).length) next.places = remaining;
      else delete next.places;
    }
    if (next.shared) {
      const remaining: Record<string, boolean> = {};
      for (const [id, on] of Object.entries(next.shared)) if (sharedIds.includes(id) !== on) remaining[id] = on;
      if (Object.keys(remaining).length) next.shared = remaining;
      else delete next.shared;
    }
    setOptimistic(next);
  }
  const todo = {
    ...baseTodo,
    ...(dirty ?? {}),
    ...(edited ?? {}),
    ...(optimistic.pinned !== undefined && { pinned: optimistic.pinned }),
    ...(optimistic.status !== undefined && { status: optimistic.status }),
    ...(optimistic.kind !== undefined && { kind: optimistic.kind }),
  };
  const shownPlaceIds = optimistic.places
    ? [...new Set([...placeIds.filter((id) => optimistic.places?.[id] !== false), ...Object.entries(optimistic.places).filter(([, on]) => on).map(([id]) => id)])]
    : placeIds;
  const shownSharedIds = optimistic.shared
    ? [...new Set([...sharedIds.filter((id) => optimistic.shared?.[id] !== false), ...Object.entries(optimistic.shared).filter(([, on]) => on).map(([id]) => id)])]
    : sharedIds;
  // Every attempt is numbered, and the newest of each kind of action is kept, so only it clears or reverts what it showed.
  const nextAttempt = () => ++attemptSeq.current;
  const begin = (key: string) => (latestAction.current[key] = nextAttempt());
  return { todo, shownPlaceIds, shownSharedIds, optimistic, setOptimistic, setEdited, nextAttempt, begin, latestAction, setLandedMeta, startMetaRefresh };
}
