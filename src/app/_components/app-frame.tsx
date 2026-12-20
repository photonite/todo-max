"use client";

import { useTrackedRouter } from "./fetch-activity";
import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { primary, secondary } from "./buttons";
import { CloseTo, CloseTodo, HomeTo, RESET_TODO, SETTLE_TODO, SWITCH_BOARD } from "./close-todo";
import { CompletionProvider } from "./completion";
import { BoardDeletionProvider } from "./board-deletion";
import { Sheet, useSheet } from "./sheet";
import { hasUnsaved } from "./unsaved";
import { TodoShell } from "./todo-shell";
import type { Frame } from "@/lib/todos/notes";
import { NotesSkeleton, TodoSkeleton } from "./skeleton";
import { setSwitchTarget, type SwitchTarget } from "./board-switch";
import { useTranslations } from "next-intl";
import { useOperationOwner } from "./operation-provider";

/** As long as the closing animation in globals.css. */
const CLOSING_MS = 200;
/** How long a page may take before its placeholder is drawn. */
const GRACE_MS = 150;

/**
 * The board, and the open todo if there is one: its note lifted over the board when
 * there's room, full screen when there isn't. The board stays rendered, so it keeps its scroll.
 */
export function AppFrame({ list, children }: { list: React.ReactNode; children: React.ReactNode }) {
  const t = useTranslations("leave");
  const operationsText = useTranslations("formOperations");
  const owner = useOperationOwner();
  const router = useTrackedRouter();
  const path = usePathname();
  const open = useSelectedLayoutSegment() === "t";
  const [asking, setAsking] = useSheet();
  const [reason, setReason] = useState<"draft" | "pending" | "both">("draft");
  const [closing, setClosing] = useState(false);
  if (closing && !open) setClosing(false);
  // A note pressed on the board or in search: its card is up at once, wearing what is already known, while the page is fetched.
  const [opening, setOpening] = useState<{ id: string; look?: { color?: string; paper?: string | null; frame?: Frame | null } }>();
  if (open && opening) setOpening(undefined);
  // The placeholders wait a moment, so a page that arrives at once is not preceded by a flash of them.
  const [lateOpening, setLateOpening] = useState<typeof opening>();
  const showOpening = !!opening && lateOpening === opening;
  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(() => setLateOpening(opening), GRACE_MS);
    return () => clearTimeout(timer);
  }, [opening]);
  const shown = open || showOpening;
  // Another board pressed: a placeholder stands in until the address changes, and the board that was there keeps its place underneath.
  const [switching, setSwitching] = useState<{ from: string }>();
  if (switching && switching.from !== path) setSwitching(undefined);
  useEffect(() => {
    const onSwitch = (e: Event) => {
      const target = (e as CustomEvent<SwitchTarget | undefined>).detail;
      setSwitching({ from: path });
      if (!target) return;
      // The name and the look of the board pressed are shown at once; the new page takes over when it arrives.
      setSwitchTarget(target);
      const layer = document.querySelector<HTMLElement>('[data-testid="surface"]');
      if (layer) { layer.dataset.surface = target.surface; layer.dataset.tint = target.tint; }
    };
    window.addEventListener(SWITCH_BOARD, onSwitch);
    return () => window.removeEventListener(SWITCH_BOARD, onSwitch);
  }, [path]);
  // Where the placeholders go: in the board's own grid, which is found when they are due.
  const [lateSwitching, setLateSwitching] = useState<{ of: typeof switching; host: HTMLElement | null }>();
  const showSwitching = !!switching && lateSwitching?.of === switching;
  useEffect(() => {
    if (!switching) return;
    const grace = setTimeout(() => {
      // Right in front of the board's own grid, so the footer and everything else keep their places.
      const grid = document.querySelector<HTMLElement>("main [data-bricks]");
      const host = grid ? document.createElement("div") : null;
      if (grid && host) { host.className = "contents"; grid.before(host); }
      setLateSwitching({ of: switching, host });
    }, GRACE_MS);
    return () => clearTimeout(grace);
  }, [switching]);
  // Whatever ends the switch (the page arriving, or giving up) puts the name back in the page's hands.
  const switchingNow = !!switching;
  useEffect(() => {
    if (switchingNow) return;
    setSwitchTarget(null);
  }, [switchingNow]);
  const placeholderHost = lateSwitching?.host;
  useEffect(() => () => placeholderHost?.remove(), [placeholderHost]);
  useEffect(() => {
    if (!switching) return;
    const timer = setTimeout(() => setSwitching(undefined), 15_000);
    return () => clearTimeout(timer);
  }, [switching]);
  useEffect(() => {
    function press(e: MouseEvent) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.closest('[data-testid="detail"]') || (link.target && link.target !== "_self")) return;
      const url = new URL(link.href, location.href);
      const id = url.origin === location.origin ? /^\/t\/([0-9a-f-]{36})\/?$/i.exec(url.pathname)?.[1] : undefined;
      if (!id) return;
      document.documentElement.dataset.nav = "opened";
      // A result that is not on the board still says how its note looks.
      const raw = link.closest<HTMLElement>("[data-look]")?.dataset.look;
      setOpening({ id, look: raw ? JSON.parse(raw) : undefined });
    }
    document.addEventListener("click", press);
    return () => document.removeEventListener("click", press);
  }, []);
  useEffect(() => {
    if (!opening) return;
    // If the page never comes, the card goes away again.
    const timer = setTimeout(() => { delete document.documentElement.dataset.nav; setOpening(undefined); }, 15_000);
    return () => clearTimeout(timer);
  }, [opening]);
  const destination = useRef("/");
  const setDestination = useCallback((href: string) => {
    destination.current = href;
  }, []);
  // The board the open todo is on, which "the board" means when it is closed.
  const home = useRef("/");
  const setHome = useCallback((href: string) => {
    home.current = href;
  }, []);

  // Clicking outside a note puts it away altogether, however deep it is.
  const toBoard = useRef(false);
  const leave = useCallback(() => {
    setAsking(false);
    setOpening(undefined);
    window.dispatchEvent(new Event(RESET_TODO));
    const toHome = toBoard.current || destination.current === "/";
    const href = toHome ? home.current : destination.current;
    const go = () => {
      window.dispatchEvent(new Event(SETTLE_TODO));
      router.push(href, { scroll: false });
    };
    // Going up to the parent swaps one note for another: there is nothing to animate away.
    if (!toHome) {
      // The next card is the one underneath: it comes back in from the side instead of lifting.
      document.documentElement.dataset.nav = "up";
      return go();
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return go();
    setClosing(true);
    setTimeout(go, CLOSING_MS);
  }, [router, setAsking]);
  const request = useCallback((board: boolean) => {
    toBoard.current = board;
    const id = /^\/t\/([0-9a-f-]{36})(?:\/|$)/i.exec(path)?.[1];
    const pending = !!id && owner.getSnapshot().some((operation) => (operation.scope === `todo:${id}` || operation.scope.startsWith(`todo:${id}:`)) && (operation.status === "pending" || operation.status === "unknown"));
    const draft = hasUnsaved();
    if (pending || draft) {
      setReason(pending ? draft ? "both" : "pending" : "draft");
      setAsking(true);
    } else leave();
  }, [leave, owner, path, setAsking]);
  const close = useCallback(() => request(false), [request]);

  useEffect(() => {
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (hasUnsaved()) e.preventDefault();
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      // Escape belongs to a sheet, a menu or a field first.
      if (document.querySelector("dialog[open], :popover-open:not([data-tooltip-layer])")) return;
      if (e.target instanceof Element && e.target.closest("input:not([type=checkbox]), textarea")) return;
      // Or this same keypress would go on to dismiss the question it opens.
      e.preventDefault();
      close();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  return (
    <CompletionProvider>
      <BoardDeletionProvider>
      <main inert={shown} data-switching={showSwitching || undefined} className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-6 px-4 pt-6">
        {list}
        {showSwitching && (lateSwitching?.host ? createPortal(<NotesSkeleton />, lateSwitching.host) : <NotesSkeleton />)}
      </main>
      <aside
        data-testid="detail"
        onClick={(e) => {
          if (e.target === e.currentTarget) request(true);
        }}
        className={shown ? `${closing ? "detail-closing " : ""}fixed inset-0 z-30 overflow-y-auto overscroll-contain bg-background lg:flex lg:items-start lg:justify-center lg:bg-black/45 lg:px-4 lg:py-16` : "hidden"}
      >
        <CloseTo value={setDestination}>
          <HomeTo value={setHome}>
            <CloseTodo value={close}>
              {showOpening && !open ? <TodoShell id={opening.id} initial={opening.look}><TodoSkeleton id={opening.id} /></TodoShell> : children}
            </CloseTodo>
          </HomeTo>
        </CloseTo>
      </aside>
      {asking && (
        <Sheet title={reason === "draft" ? t("title") : operationsText("leaveTitle")} onClose={() => setAsking(false)}>
          <p className="mb-4 text-sm">{reason === "draft" ? t("body") : operationsText(reason === "both" ? "leaveMixedBody" : "leaveBody")}</p>
          <div className="flex justify-end gap-2">
            <button type="button" className={`${secondary} ${reason !== "pending" ? "text-danger" : ""}`} onClick={leave}>{reason === "draft" ? t("discard") : operationsText(reason === "both" ? "leaveDiscard" : "leave")}</button>
            <button type="button" className={primary} autoFocus onClick={() => setAsking(false)}>{reason === "draft" ? t("keep") : operationsText("stay")}</button>
          </div>
        </Sheet>
      )}
      </BoardDeletionProvider>
    </CompletionProvider>
  );
}
