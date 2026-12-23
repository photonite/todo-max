"use client";

import { useTrackedRouter } from "./fetch-activity";
import Link from "next/link";
import { useCardLook } from "./todo-shell";
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { CloseTo, CloseTodo, HomeTo, RESET_TODO, SETTLE_TODO } from "./close-todo";
import { boardHref, todoHref, type Board } from "@/lib/todos/boards";
import { PeopleList } from "./assign";
import { Attachments } from "./attachments";
import { Subtasks } from "./subtasks";
import { hasUnsaved } from "./unsaved";
import { useBackgroundSave } from "./use-background-save";
import { pinScope, sendPin } from "@/lib/form-operations/todo-pin-client";
import { sendStatus, statusScope } from "@/lib/form-operations/todo-status-client";
import { departureScope, sendDepartureDestination, type Departure } from "@/lib/form-operations/todo-departure-client";
import { boardCardScope, kindScope, moveBoardScope, sendBoardCard, sendKind, sendPlace } from "@/lib/form-operations/todo-screen-client";
import { arrangeOrder } from "@/lib/form-operations/board-arrange-client";
import { noteLookOrder, saveNoteLook, type NoteLookSetting } from "@/lib/form-operations/note-look-client";
import type { Kind } from "@/lib/todos/kinds";
import { hasDue, hasStatus } from "@/lib/todos/kinds";
import type { Color, Frame, Paper, Size } from "@/lib/todos/notes";
import { hasEarlierText, sharingWarning, type ActivityRow } from "@/lib/todos/activity";
import { useLocale, useTranslations } from "next-intl";

import { directionOf } from "@/i18n/locales";
import { textDirection } from "@/lib/text-direction";
import type { Profiles, Todo } from "@/lib/todos/view";
import type { Suggestion } from "@/lib/sharing/suggestions";
import { LookNote } from "./frame";
import { BrushGlyph, CheckGlyph, MinusGlyph, PlusGlyph } from "./glyphs";
import { LookPanel } from "./look-panel";
import { Rich } from "./rich";
import { Timeline } from "./timeline";
import type { CommentRow } from "@/lib/todos/timeline";
import { Avatar } from "./avatar";
import { iconButton } from "./buttons";
import { Checkbox } from "./checkbox";
import { useCompletion } from "./completion";
import { PeoplePanel } from "./people-panel";
import { useSheet } from "./sheet";
import { InlineText } from "./inline-field";
import { freshSeeds } from "./seed";
import { DateField } from "./date-field";
import { saveTodoEdit, type DescriptionConflict } from "@/lib/form-operations/todo-edit-client";
import { validateTodo } from "@/lib/todos/validation";
import { useUnsaved } from "./unsaved";
import { usePendingNotes } from "./pending-notes";
import { Fit } from "./fit-title";
import { Icon } from "./icon";
import { Picker } from "./picker";
import { ExportButton } from "./export-panel";
import { useOperationOwner, useOperations } from "./operation-provider";

// Narrower than it is tall, so all ten choices and the delete button share a line on a phone.

/**
 * Remounted to put its forms away when it is opened again after being closed. Not while it is
 * closing: it stays on screen until the board has loaded, and would be seen snapping back.
 */
export function TodoScreen(props: React.ComponentProps<typeof OpenTodo>) {
  const [round, setRound] = useState(0);
  const shown = useRef(false);
  const discarded = useRef(false);
  useLayoutEffect(() => {
    const discard = () => {
      discarded.current = true;
    };
    // Just before the note goes: an update to one that is already away waits until it comes back, and would show the old text first.
    const settle = () => {
      // Only a draft is cleared early. An untouched form is put away on return, so nothing snaps back as it goes.
      if (discarded.current && hasUnsaved()) setRound((n) => n + 1);
    };
    // Effects run again when Next un-hides the route. Leaving by the browser's back button keeps a draft.
    if (shown.current && (discarded.current || !hasUnsaved())) setRound((n) => n + 1);
    discarded.current = false;
    shown.current = true;
    window.addEventListener(RESET_TODO, discard);
    window.addEventListener(SETTLE_TODO, settle);
    return () => {
      window.removeEventListener(RESET_TODO, discard);
      window.removeEventListener(SETTLE_TODO, settle);
    };
  }, []);
  return <OpenTodo key={round} {...props} />;
}

function OpenTodo({
  todo: baseTodo,
  parent,
  subtasks,
  below,
  activity,
  activityInvitees,
  comments,
  avatars,
  suggestions,
  user,
  boards,
  boardId,
  placeIds,
  sharedIds,
  viewingBoard,
  deletableIds,
}: {
  /** The viewer's boards, the one to go back to, and every place this todo is on for them ("focus" or a board id). */
  boards: Board[];
  boardId: string | null;
  placeIds: string[];
  sharedIds: string[];
  viewingBoard: string | null;
  deletableIds: string[];
  todo: Todo;
  /** The todo this is a part of, if the viewer can see it. */
  parent: { id: string; title: string } | null;
  subtasks: Todo[];
  /** How many todos are under this one, at every level. */
  below: number;
  activity: ActivityRow[];
  activityInvitees: import("@/lib/todos/activity").ActivityInvitee[];
  comments: CommentRow[];
  avatars: Profiles;
  suggestions: Suggestion[];
  user: { id: string; email: string };
}) {
  const t = useTranslations("todo");
  const dir = directionOf(useLocale());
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
  const pendingNotes = usePendingNotes();
  const dirty = pendingNotes.dirtyOf(baseTodo.id, viewingBoard);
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
  const c = useTranslations("common");
  const look = useTranslations("look");
  const statusT = useTranslations("status");
  const activityT = useTranslations("activity");
  const operationOwner = useOperationOwner();
  const operations = useOperations();
  const save = useBackgroundSave();
  // A style choice shows at once and saves in the background; a key leaves the draft when the server shows it or its save fails.
  const locale = useLocale();
  const router = useTrackedRouter();
  const formText = useTranslations("formOperations");
  const [styled, setStyled] = useState<{ color?: Color; paper?: Paper; size?: Size | null; frame?: Frame | null }>({});
  const latest = useRef<Record<string, string | null>>({});
  const lookScope = `todo-look:${todo.id}`;
  const styleSaving = operations.some((operation) => operation.scope === lookScope && operation.status === "pending");
  const shown = {
    color: styled.color ?? todo.color,
    paper: styled.paper ?? todo.paper,
    size: "size" in styled ? styled.size! : todo.size,
    frame: "frame" in styled ? styled.frame! : todo.frame,
  };
  // When the server shows a choice, the draft for it is done.
  const [served, setServed] = useState({ color: todo.color, paper: todo.paper, size: todo.size, frame: todo.frame });
  if (served.color !== todo.color || served.paper !== todo.paper || served.size !== todo.size || served.frame !== todo.frame) {
    setServed({ color: todo.color, paper: todo.paper, size: todo.size, frame: todo.frame });
    const next = { ...styled };
    if (next.color === todo.color) delete next.color;
    if (next.paper === todo.paper) delete next.paper;
    if ("size" in next && next.size === todo.size) delete next.size;
    if ("frame" in next && next.frame === todo.frame) delete next.frame;
    setStyled(next);
  }
  function chooseLook(setting: NoteLookSetting, value: string | null) {
    if (!operationOwner.getAccountId()) {
      setError(formText("authenticationError"));
      return;
    }
    setError(undefined);
    latest.current[setting] = value;
    setStyled((draft) => ({ ...draft, [setting]: value }));
    const draft = { todo: todo.id, setting, value: value ?? "", board: viewingBoard ?? "" };
    const operation = operationOwner.start({
      scope: lookScope,
      label: `${todo.title} · ${look("style")}`,
      authenticationError: formText("authenticationError"),
      order: noteLookOrder(draft),
      send: (token) => saveNoteLook(draft, token, locale, { authentication: formText("authenticationError"), rejected: t("error") }),
    });
    pendingNotes.patch(todo.id, operation.id, { [setting]: value }, setting === "frame" || setting === "size" ? viewingBoard : undefined);
    void operation.settled.then((result) => {
      if (result.status === "succeeded") {
        // One refresh once the last style save of this note is done, not one per click.
        const last = !operationOwner.getSnapshot().some((o) => o.scope === lookScope && o.status === "pending");
        pendingNotes.landDirty(operation.id, last);
        return;
      }
      pendingNotes.dropDirty(operation.id);
      if (result.status === "account-changed") return;
      // Only the newest choice of a setting goes back; an older failure leaves the newer one showing.
      if (latest.current[setting] === value) setStyled((d) => { const next = { ...d }; delete next[setting]; return next; });
      setError(result.status === "failed" ? result.error : formText("unknown"));
    });
  }
  const [mode, setMode] = useState<"view" | "delete" | "leave" | "kind">("view");
  // A card opened as it was written has its own screen now: forget the seed, and the mark that asked the page to wait for the save.
  useEffect(() => {
    freshSeeds.delete(baseTodo.id);
    document.cookie = "fresh-card=; path=/; max-age=0";
  }, [baseTodo.id]);
  const formT = useTranslations("form");
  const errorsText = useTranslations("errors");
  type Field = "title" | "description" | "dueDate";
  const [fieldError, setFieldError] = useState<{ field: Field; message: string; typed: string; n: number; conflict?: DescriptionConflict } | null>(null);
  // A description is not editable again until its save has landed and the refresh has brought its new version.
  const [descriptionSaving, setDescriptionSaving] = useState(false);
  const [descriptionLanded, setDescriptionLanded] = useState(false);
  if (descriptionSaving && descriptionLanded && !dirty) {
    setDescriptionSaving(false);
    setDescriptionLanded(false);
  }
  // Should the refresh never bring the new version, the description does not stay shut for good.
  useEffect(() => {
    if (!descriptionLanded) return;
    const timer = setTimeout(() => { setDescriptionSaving(false); setDescriptionLanded(false); }, 8000);
    return () => clearTimeout(timer);
  }, [descriptionLanded]);
  // What the description was when its editing began, so a collaborator's newer one arriving meanwhile is a conflict, not overwritten.
  const descriptionBase = useRef<{ version: number; description: string } | null>(null);
  // The newest save of each field: an older one that fails afterwards must not reopen the field over it.
  const newestEdit = useRef<Partial<Record<Field, number>>>({});
  const typing = useRef(0);
  useUnsaved(() => typing.current > 0);
  const typingIn = useCallback((on: boolean) => { typing.current = Math.max(0, typing.current + (on ? 1 : -1)); }, []);
  const [people, setPeople] = useSheet();
  const [error, setError] = useState<string>();
  const mounted = useRef(true);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const { crossing, reopening, toggle } = useCompletion();
  const closeTodo = useContext(CloseTodo);
  const setDestination = useContext(CloseTo);
  const setHome = useContext(HomeTo);
  const boardT = useTranslations("boards");
  // A pinned subtask opened from its own note closes back to the board.
  const search = useSearchParams();
  const fromBoard = search.get("from") === "board";
  // What a button in an email asked for. Nothing is changed until it is confirmed here.
  const step = search.get("do");
  const root = useRef<HTMLDivElement>(null);
  const clearStep = useCallback(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("do");
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }, []);
  useEffect(() => {
    if (step !== "reply" && step !== "share") return;
    // After the note has finished opening, which moves the focus itself.
    const timer = setTimeout(() => {
      if (step === "reply") root.current?.querySelector<HTMLTextAreaElement>('textarea[data-composer]')?.focus();
      else if (todo.manages) setPeople(true);
      clearStep();
    }, 350);
    return () => clearTimeout(timer);
  }, [step, todo.manages, setPeople, clearStep]);
  const destination = parent && !fromBoard ? todoHref(parent.id, viewingBoard) : "/";
  useLayoutEffect(() => {
    setDestination(destination);
    return () => setDestination("/");
  }, [destination, setDestination]);
  // Closing the todo goes back to the board it is on.
  useLayoutEffect(() => {
    setHome(boardHref(viewingBoard ?? boardId));
    return () => setHome("/");
  }, [boardId, viewingBoard, setHome]);
  const close = useCallback(() => setMode("view"), [setMode]);
  // Each field saves where it is edited. The other two go along as they are shown, and the description only counts as changed when it is.
  function commitField(field: Field, next: string) {
    const values = { title: todo.title, description: todo.description ?? "", dueDate: todo.due_date ?? "", [field]: next };
    const conflict = fieldError?.conflict;
    const fail = (message: string, found?: DescriptionConflict) => setFieldError({ field, message, typed: next, n: ++attemptSeq.current, conflict: found ?? conflict });
    if (!operationOwner.hasToken()) return fail(formText("authenticationError"));
    const check = validateTodo(values, errorsText);
    if (!check.ok) return fail(check.error);
    setFieldError(null);
    const base = conflict ?? (field === "description" ? descriptionBase.current : null) ?? { version: baseTodo.descriptionVersion, description: baseTodo.description ?? "" };
    if (field === "description") descriptionBase.current = null;
    const attempt = (newestEdit.current[field] = (newestEdit.current[field] ?? 0) + 1);
    const sent = { ...values, description: field === "description" ? values.description : base.description };
    const patch = { title: values.title.trim(), description: values.description, due_date: values.dueDate || null };
    if (field === "description") setDescriptionSaving(true);
    let found: DescriptionConflict | undefined;
    const operation = operationOwner.start({
      scope: `todo:${todo.id}`,
      order: `todo-edit:${todo.id}`,
      label: `${t("save")}: ${patch.title}`,
      // What Recover draft reopens if this save fails after the card is left.
      snapshot: { ...values, _recovery: "note-edit", id: todo.id, color: todo.color, paper: todo.paper, kind: todo.kind, baseVersion: String(base.version), baseDescription: base.description },
      authenticationError: formText("authenticationError"),
      send: (token) => saveTodoEdit(todo.id, { ...sent, baseVersion: base.version, baseDescription: base.description, only: field }, token, locale,
        { authentication: formText("authenticationError"), rejected: formText("saveError") }, (c) => { found = c; }),
    });
    setEdited(patch);
    pendingNotes.patch(todo.id, operation.id, patch);
    void operation.settled.then((result) => {
      if (result.status === "succeeded") {
        if (field === "description") setDescriptionLanded(true);
        pendingNotes.landDirty(operation.id);
        return;
      }
      if (field === "description") { setDescriptionSaving(false); setDescriptionLanded(false); }
      setEdited(null);
      pendingNotes.dropDirty(operation.id);
      if (result.status === "account-changed" || newestEdit.current[field] !== attempt) return;
      fail(result.status === "failed" ? result.error : formText("unknown"), found);
    });
  }
  const personalBoards = boards.filter((b) => !b.isShared);
  const sharedBoards = boards.filter((b) => b.isShared && b.id);
  const movable = !parent;
  const closePeople = useCallback(() => setPeople(false), [setPeople]);
  useEffect(() => {
    if (!people) return;
    // Escape closes the people details first, and only then the note. Capturing, to get there before the frame does.
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (e.target instanceof Element && e.target.closest("input:not([type=checkbox]), textarea")) return;
      e.preventDefault();
      closePeople();
    }
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [people, closePeople]);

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
    const attempt = ++attemptSeq.current;
    latestAction.current.pinned = attempt;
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
    const attempt = ++attemptSeq.current;
    latestAction.current.status = attempt;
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
    const attempt = ++attemptSeq.current;
    latestAction.current.kind = attempt;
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
    const attempt = ++attemptSeq.current;
    latestAction.current[key] = attempt;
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
    const attempt = ++attemptSeq.current;
    latestAction.current[key] = attempt;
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

  const done = todo.status === "done";
  const struck = (done && !reopening.has(todo.id)) || crossing.has(todo.id);
  const owner = todo.role === "owner";
  const { manages } = todo;
  const member = todo.members.some((m) => m.id === user.id);
  const assignedToMe = todo.assignees.some((p) => p.id === user.id);
  // A shared todo is "accepted" until someone starts it. Only a subtask is open with other people on it.
  const canStart = todo.status === "accepted" ? !owner || assignedToMe : todo.status === "open" && (!!parent || !owner);
  // The newest description edit; without one, the text is as the owner wrote it.
  const edit = activity.find((row) => row.kind === "description");
  const writer = edit?.actor_name
    ? { id: edit.actor_id, name: edit.actor_name, avatar: (edit.actor_id && avatars.get(edit.actor_id)?.avatar) || null }
    : todo.owner;
  const asking =
    step === "reopen" && done ? { question: t("askReopen"), kind: "toggle" as const }
    : step === "done" && !done ? { question: t("askDone"), kind: "toggle" as const }
    : step === "start" && canStart ? { question: t("askStart"), kind: "start" as const }
    : null;
  useCardLook(shown.color, shown.paper, shown.frame);
  const writerName = writer.id === user.id ? t("you") : writer.name;
  const writerLabel = edit ? t("lastEdited", { name: writerName }) : t("writtenBy", { name: writerName });
  return (
    <div ref={root} className="contents">
      {parent && destination !== "/" ? (
        // On a subtask the way back is up, and says where to.
        <Link href={destination} scroll={false} onNavigate={(e) => { e.preventDefault(); closeTodo(); }} data-testid="parent" aria-label={t("backTo", { title: parent.title })} className="-mx-1 -mb-6 mt-2 flex min-h-10 max-w-full items-center gap-1.5 self-start rounded-full py-1 pe-3 ps-2 text-sm note-muted motion-safe:transition hover:bg-foreground/[0.08]">
          <svg aria-hidden viewBox="0 0 24 24" className="size-5 shrink-0 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4 4 9l5 5" /><path d="M4 9h10a6 6 0 0 1 6 6v5" /></svg>
          <span dir="auto" className="min-w-0 truncate"><Rich text={parent.title} /></span>
        </Link>
      ) : parent && (
        <Link href={todoHref(parent.id, viewingBoard)} scroll={false} onNavigate={(e) => { if (hasUnsaved() || operationOwner.getSnapshot().some((operation) => operation.scope === `todo:${todo.id}` && (operation.status === "pending" || operation.status === "unknown"))) { e.preventDefault(); closeTodo(); } }} data-testid="parent" className="-mb-7 flex min-h-9 max-w-full items-center gap-1.5 self-start pt-2 text-sm note-muted hover:underline">
          <span className="shrink-0">{t("in")}</span>
          <span dir="auto" className="min-w-0 truncate"><Rich text={parent.title} /></span>
        </Link>
      )}
      <div className="-mx-2 flex items-start gap-1 pt-2">
        {destination === "/" && (
          <Link href="/" scroll={false} onNavigate={(e) => { e.preventDefault(); closeTodo(); }} className={iconButton} aria-label={t("backAll")} data-tooltip={t("back")}>
            <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg>
          </Link>
        )}
        {hasStatus(todo.kind) && (
          <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
            <Checkbox
              size={30}
              aria-label={struck ? t("reopen", { title: todo.title }) : t("mark", { title: todo.title })}
              checked={struck}
              onChange={() => {
                if (optimistic.status !== undefined) setOptimistic((cur) => { const copy = { ...cur }; delete copy.status; return copy; });
                toggle(todo);
              }}
            />
          </label>
        )}
        <div className="min-w-0 flex-1">
          <InlineText
            key={fieldError?.field === "title" ? `error-${fieldError.n}` : "title"}
            value={todo.title} editable label={formT("title")} placeholder={formT(todo.kind === "note" ? "titlePlaceholderNote" : "titlePlaceholder")}
            startEditing={fieldError?.field === "title"} typed={fieldError?.field === "title" ? fieldError.typed : undefined}
            onCommit={(text) => commitField("title", text)} onEditing={typingIn}
            className="py-1 font-hand text-2xl leading-9 break-words"
          >
            <Fit as="h2" text={todo.title} dir="auto" className={`min-w-0 py-1 font-hand text-2xl leading-9 break-words ${struck ? "line-through decoration-2" : ""}`}><Rich text={todo.title} /></Fit>
          </InlineText>
          {fieldError?.field === "title" && <p role="alert" className="text-sm text-danger">{fieldError.message}</p>}
        </div>
        {canStart && (
          <button type="button" className={iconButton} aria-label={t("start")} data-tooltip={t("start")} onClick={startTodo}>
            <Icon e="✍️" />
          </button>
        )}
        <button type="button" className={`${iconButton} ${todo.pinned ? "before:bg-foreground/10" : ""}`} aria-label={todo.pinned ? t("unpin") : t("pin")} data-tooltip={todo.pinned ? t("unpin") : t("pin")} onClick={togglePin}>
          <Icon e="📌" className={`text-xl motion-safe:transition ${todo.pinned ? "-rotate-45 drop-shadow" : "opacity-40 grayscale"}`} />
        </button>
      </div>

      {asking && mode === "view" && (
        <div data-testid="email-step" className="note-drop -mt-2 flex items-center justify-between gap-2 rounded-xl border border-dashed border-foreground/30 bg-foreground/[0.03] py-1 pe-1 ps-4">
          <span>{asking.question}</span>
          <span className="flex">
            <button type="button" className={iconButton} aria-label={t("yes")} data-tooltip={t("yes")} onClick={() => { clearStep(); if (asking.kind === "start") startTodo(); else toggle(todo); }}>
              <Icon e="✅" />
            </button>
            <button type="button" className={iconButton} aria-label={t("notNow")} data-tooltip={t("notNow")} onClick={clearStep}>
              <Icon e="✖️" />
            </button>
          </span>
        </div>
      )}

      <div dir={textDirection(todo.description ?? "", dir)} className="-mt-3 flex items-start gap-3">
        {todo.description && (
          <span data-testid="description-author" className="mt-2.5 flex shrink-0" data-tooltip={writerLabel}>
            <Avatar name={writer.name} url={writer.avatar} />
            <span className="sr-only">{writerLabel}</span>
          </span>
        )}
        <div className="min-w-0 flex-1">
          <InlineText
            key={fieldError?.field === "description" ? `error-${fieldError.n}` : "description"}
            value={todo.description ?? ""} editable={!descriptionSaving} multiline label={formT("description")} placeholder={formT("descriptionPlaceholder")}
            startEditing={fieldError?.field === "description"} typed={fieldError?.field === "description" ? fieldError.typed : undefined}
            onCommit={(text) => commitField("description", text)}
            onEditing={(on) => { if (on) descriptionBase.current = { version: baseTodo.descriptionVersion, description: baseTodo.description ?? "" }; typingIn(on); }}
            className="pt-2 text-xl leading-8 break-words whitespace-pre-wrap"
          >
            {todo.description ? <p dir="auto" data-testid="description" className="pt-2 text-xl leading-8 break-words whitespace-pre-wrap"><Rich text={todo.description} /></p> : null}
          </InlineText>
          {fieldError?.field === "description" && (
            <div role="alert" className="text-sm text-danger">
              <p>{fieldError.message}</p>
              {fieldError.conflict && (
                <div data-testid="conflict" className="mt-1 rounded-lg bg-foreground/5 p-3 text-foreground">
                  <p className="mb-1 text-xs">{formT("currentDescription")}</p>
                  <p className="whitespace-pre-wrap break-words"><Rich text={fieldError.conflict.description || formT("empty")} /></p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
          <div dir={dir} className="-mt-4 flex items-center justify-between gap-3">
            <div className="note-muted text-sm">
              {hasDue(todo.kind) && <DateField status={todo.status} key={`${todo.due_date ?? ""}:${fieldError?.field === "dueDate" ? fieldError.n : 0}`} name="dueDate" initial={todo.due_date ?? ""} onChange={(date) => commitField("dueDate", date)} />}
              {fieldError?.field === "dueDate" && <p role="alert" className="text-danger">{fieldError.message}</p>}
            </div>
            <div className="flex min-w-0 items-center gap-1">
            {todo.assignees.length > 0 && (
              <span data-testid="assigned-summary" className="flex items-center">
                {assignedToMe && <span aria-hidden data-testid="assigned-to-you" className="rounded-full border border-current/40 px-1.5 text-[11px] leading-4 whitespace-nowrap">{t("forYou")}</span>}
                <span className="sr-only">{t("forNames", { names: todo.assignees.map((p) => (p.id === user.id ? t("you") : p.name)).join(", ") })}</span>
              </span>
            )}
            <ul data-testid="people-section" aria-label={t("people")} className="flex min-w-0 flex-wrap justify-end ps-4">
              {todo.people.map((person, i) => {
                const name = person.id === user.id ? t("You") : person.name;
                const label = i === 0 ? t("ownerTip", { name }) : name;
                return (
                  <li key={person.id} data-testid={i === 0 ? "owner" : "person"} className="-ms-4">
                    <button type="button" className="relative flex h-11 w-9 items-center justify-center motion-safe:transition hover:z-10 hover:-translate-y-1 focus-visible:z-10 focus-visible:-translate-y-1" aria-label={label} aria-expanded={people} data-tooltip={label} onClick={() => setPeople(!people)}>
                      <span className="flex rounded-full ring-2 ring-[var(--note)]"><Avatar name={person.name} url={person.avatar} /></span>
                      {todo.assignees.some((a) => a.id === person.id) && <Icon e="🎯" className="!absolute end-0 bottom-0.5 text-xs leading-none" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            {manages && (
              <button type="button" className={iconButton} aria-label={t("share")} aria-expanded={people} data-tooltip={t("share")} onClick={() => setPeople(!people)}>
                <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="10" cy="8" r="3.6" />
                  <path d="M3.5 20c.4-3.6 3-5.6 6.5-5.6s6.1 2 6.500 5.600M19 7.500v6M16 10.500h6" />
                </svg>
              </button>
            )}
            </div>
          </div>

          {people && (
            <section aria-label={t("people")} className="note-drop rounded-xl border border-dashed border-foreground/30 bg-foreground/[0.03] p-3">
              {manages ? (
                <PeoplePanel todo={todo} userId={user.id} warning={sharingWarning(hasEarlierText(activity), activityT)} suggestions={suggestions} user={user.email} onClose={closePeople} />
              ) : (
                <PeopleList todo={todo} userId={user.id} lookup={{ suggestions, user: user.email }} />
              )}
            </section>
          )}

          {/* While a note is being edited nothing else of it is shown, until the edit is saved or discarded. These stay mounted, so what was half typed in them is kept. */}
          <div className="contents">
          <Attachments todo={todo} userId={user.id} />

          <Subtasks subtasks={subtasks} parent={{ id: todo.id, title: todo.title }} userId={user.id} lookup={{ suggestions, user: user.email }} viewingBoard={viewingBoard} deletableIds={deletableIds} />

          <Timeline todoId={todo.id} activity={activity} invitees={activityInvitees} comments={comments} userId={user.id} owner={manages} avatars={avatars}>
            {/* The activity says how the todo got here; this is for screen readers. */}
            {todo.status && <p data-testid="status" className="sr-only">{statusT(todo.status)}</p>}
          </Timeline>
          </div>

          <div className="flex items-center gap-1">
            {mode === "view" && (
              <>
                {movable && (
                  <>
                    <button type="button" popoverTarget={`board-${todo.id}`} className={`${iconButton} ms-auto`} aria-label={boardT("move")} data-tooltip={boardT("move")} data-testid="board-button">
                      <Icon e="📌" />
                    </button>
                    <Picker id={`board-${todo.id}`} data-testid="board-menu" className="style-menu note paper min-w-[15rem] p-2">
                      <p className="px-2 pb-1 font-hand text-base note-muted">{sharedBoards.length ? boardT("personalBoards") : boardT("moveTo")}</p>
                      {personalBoards.map((b) => {
                        const here = shownPlaceIds.includes(b.id ?? "focus");
                        // The menu stays open, so a card can be put on several boards in one go.
                        return (
                          <button key={b.id ?? "default"} type="button" aria-pressed={here} data-testid="board-choice" className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-start hover:bg-foreground/[0.06] ${here ? "bg-foreground/10 ring-1 ring-current/30" : ""}`} onClick={() => placeOn(b.id ?? "focus", !here)}>
                            <span aria-hidden data-color={b.color} className="block size-4 shrink-0 rounded-[3px] border border-current/30 bg-[var(--note)]" />
                            <span dir="auto" className="min-w-0 flex-1 truncate"><Rich text={b.name} /></span>
                            <span role="img" aria-label={boardT(here ? "takeOff" : "add")} data-tooltip={boardT(here ? "takeOff" : "add")} className="grid size-6 shrink-0 place-items-center">{here ? <MinusGlyph className="size-4" /> : <PlusGlyph className="size-4" />}</span>
                          </button>
                        );
                      })}
                      {sharedBoards.length > 0 && <p className="px-2 pt-2 pb-1 font-hand text-base note-muted">{boardT("sharedBoards")}</p>}
                      {sharedBoards.map((b) => {
                        const onBoard = b.id !== null && shownSharedIds.includes(b.id);
                        const canRemove = owner || !b.guest || b.canManage;
                        return (
                          <button key={b.id} type="button" disabled={onBoard && !canRemove} aria-pressed={onBoard} data-testid="shared-board-choice" className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-start hover:bg-foreground/[0.06] disabled:opacity-60" onClick={() => changeBoardCard(b, onBoard ? "remove" : "add")}>
                            <span aria-hidden data-color={b.color} className="block size-4 shrink-0 rounded-[3px] border border-current/30 bg-[var(--note)]" />
                            <span dir="auto" className="min-w-0 flex-1 truncate"><Rich text={b.name} /></span>
                            <span role="img" aria-label={onBoard ? (canRemove ? boardT("removeCard") : boardT("onBoard")) : boardT("add")} data-tooltip={onBoard ? (canRemove ? boardT("removeCard") : boardT("onBoard")) : boardT("add")} className="grid size-6 shrink-0 place-items-center">{onBoard ? (canRemove ? <MinusGlyph className="size-4" /> : <CheckGlyph className="size-4" />) : <PlusGlyph className="size-4" />}</span>
                          </button>
                        );
                      })}
                    </Picker>
                  </>
                )}
                {manages && (
                  <button type="button" className={`${iconButton} ${movable ? "" : "ms-auto"}`} aria-label={hasStatus(todo.kind) ? t("makeNote") : t("makeTodo")} data-tooltip={hasStatus(todo.kind) ? t("makeNote") : t("makeTodo")} data-testid="kind-button" onClick={() => (hasStatus(todo.kind) ? setMode("kind") : changeKind("todo"))}>
                    <Icon e={hasStatus(todo.kind) ? "📝" : "☑️"} />
                  </button>
                )}
                {manages && <span aria-hidden className="mx-1.5 h-5 w-px bg-current/25" />}
                <button type="button" popoverTarget={`style-${todo.id}`} className={`relative flex h-11 items-center gap-0.5 rounded-xl px-2 hover:bg-foreground/[0.07] ${movable || manages ? "" : "ms-auto"}`} aria-label={look("style")} data-tooltip={look("style")}>
                  <LookNote color={shown.color} paper={shown.paper} size={shown.size} frame={shown.frame} />
                  <BrushGlyph className="relative -ms-3 size-7 shrink-0 translate-y-2" />
                  {styleSaving && <span aria-hidden data-testid="style-saving" className="absolute end-1 top-1 size-2 rounded-full bg-foreground/60 motion-safe:animate-pulse" />}
                </button>
                <Picker id={`style-${todo.id}`} data-testid="style" className="style-menu min-w-[19rem] rounded-xl bg-white p-2 text-[#262420] shadow-xl ring-1 ring-black/10 [color-scheme:light]">
                  <div className="flex flex-col gap-1.5">
                    <LookPanel
                      color={shown.color}
                      paper={shown.paper}
                      size={shown.size}
                      frame={shown.frame}
                      {...(owner && !parent && { onColor: (col: Color) => chooseLook("color", col), onPaper: (p: Paper) => chooseLook("paper", p) })}
                      onSize={(z) => chooseLook("size", z)}
                      onFrame={(f) => chooseLook("frame", f)}
                    />
                  </div>
                </Picker>
                {/* Exporting is not editing the card: it is kept apart from the tools that do. */}
                <span aria-hidden className="mx-1.5 h-5 w-px bg-current/25" />
                <ExportButton scope="card" id={todo.id} board={viewingBoard} panel={`export-${todo.id}`} />
              </>
            )}
            <div className={mode === "view" ? "" : "ms-auto"}>
            {mode === "delete" || mode === "leave" || mode === "kind" ? (
              <div className="flex flex-wrap items-center justify-end gap-3">
                <span className="text-sm">{mode === "kind" ? t("kindWarn") : mode === "leave" ? t("leaveAsk") : below ? t("deleteSubs", { count: below }) : t("deletePerm")}</span>
                <button type="button" className={iconButton} disabled={mode !== "kind" && departing} aria-label={c("confirm")} data-tooltip={mode === "kind" ? t("yesNote") : mode === "delete" ? t("yesDelete") : t("yesLeave")} onClick={() => (mode === "kind" ? changeKind("note") : departTodo(mode))}>
                  <Icon e="✅" />
                </button>
                <button type="button" className={iconButton} aria-label={c("cancel")} data-tooltip={c("cancel")} onClick={close}>
                  <Icon e="✖️" />
                </button>
              </div>
            ) : deletableIds.includes(todo.id) || member ? (
              <button type="button" className={iconButton} disabled={departing} aria-label={deletableIds.includes(todo.id) ? t("deleteTodo") : t("leaveTodo")} data-tooltip={deletableIds.includes(todo.id) ? t("deleteTodo") : t("leaveTodo")} onClick={() => setMode(deletableIds.includes(todo.id) ? "delete" : "leave")}>
                <Icon e={deletableIds.includes(todo.id) ? "🗑️" : "👋"} />
              </button>
            ) : null}
            </div>
          </div>

      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
