"use client";

import { useTrackedRouter } from "@/app/_components/saving/fetch-activity";
import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CloseTo, CloseTodo, HomeTo, RESET_TODO, SETTLE_TODO, SWITCH_BOARD } from "@/app/_components/card/close-todo";
import { CompletionProvider } from "@/app/_components/card/completion";
import { BoardDeletionProvider } from "@/app/_components/board/board-deletion";
import { ConfirmNote } from "@/app/_components/ui/confirm-note";
import { useSheet } from "@/app/_components/ui/sheet";
import { hasUnsaved } from "@/app/_components/saving/unsaved";
import { TodoShell } from "@/app/_components/card/todo-shell";
import type { Frame } from "@/lib/todos/notes";
import { TodoSkeleton } from "@/app/_components/card/skeleton";
import { freshSeeds, OPEN_FRESH } from "@/app/_components/ui/seed";
import { setSwitchShown, setSwitchTarget, type SwitchTarget } from "@/app/_components/board/board-switch";
import { useTranslations } from "next-intl";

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
  const router = useTrackedRouter();
  const path = usePathname();
  const open = useSelectedLayoutSegment() === "t";
  const [asking, setAsking] = useSheet();
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelClose = useCallback(() => {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);
  useEffect(() => cancelClose, [cancelClose]);
  if (closing && !open) setClosing(false);
  // A note pressed on the board or in search: its card is up at once, wearing what is already known, while the page is fetched.
  const [opening, setOpening] = useState<{ id: string; look?: { color?: string; paper?: string | null; frame?: Frame | null } }>();
  if (open && opening) setOpening(undefined);
  // The placeholders wait a moment, so a page that arrives at once is not preceded by a flash of them.
  const [lateOpening, setLateOpening] = useState<typeof opening>();
  const showOpening = !!opening && (lateOpening === opening || freshSeeds.has(opening.id));
  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(() => setLateOpening(opening), GRACE_MS);
    return () => clearTimeout(timer);
  }, [opening]);
  const shown = open || showOpening;
  // Another board pressed: its name, look, and placeholders stand in until the target address arrives (or we give up).
  const [switching, setSwitching] = useState<SwitchTarget>();
  if (switching && switching.href === path) setSwitching(undefined);
  useEffect(() => {
    const onSwitch = (e: Event) => {
      const target = (e as CustomEvent<SwitchTarget | undefined>).detail;
      if (!target) return;
      setSwitching(target);
      setSwitchTarget(target);
      setSwitchShown(false);
    };
    window.addEventListener(SWITCH_BOARD, onSwitch);
    return () => window.removeEventListener(SWITCH_BOARD, onSwitch);
  }, []);
  useEffect(() => {
    if (!switching) {
      setSwitchTarget(null);
      return;
    }
    const grace = setTimeout(() => setSwitchShown(true), GRACE_MS);
    const giveUp = setTimeout(() => setSwitching(undefined), 15_000);
    return () => {
      clearTimeout(grace);
      clearTimeout(giveUp);
    };
  }, [switching]);
  useEffect(() => () => setSwitchTarget(null), []);
  // The board the open todo is on, which "the board" means when it is closed.
  const home = useRef("/");
  const setHome = useCallback((href: string) => {
    home.current = href;
  }, []);

  useEffect(() => {
    const fresh = (e: Event) => {
      cancelClose();
      setClosing(false);
      const { id, home: back } = (e as CustomEvent<{ id: string; home: string }>).detail;
      // Closing the card before its page has arrived goes back to the board it was made on, not to Focus.
      home.current = back;
      setOpening({ id });
    };
    window.addEventListener(OPEN_FRESH, fresh);
    return () => window.removeEventListener(OPEN_FRESH, fresh);
  }, [cancelClose]);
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
      cancelClose();
      setClosing(false);
      setOpening({ id, look: raw ? JSON.parse(raw) : undefined });
    }
    document.addEventListener("click", press);
    return () => document.removeEventListener("click", press);
  }, [cancelClose]);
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
    cancelClose();
    setClosing(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return go();
    closeTimer.current = setTimeout(() => { closeTimer.current = null; go(); }, CLOSING_MS);
  }, [router, setAsking, cancelClose]);
  const request = useCallback((board: boolean) => {
    toBoard.current = board;
    if (hasUnsaved()) setAsking(true);
    else leave();
  }, [leave, setAsking]);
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
      <main inert={shown && !closing} className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-6 px-4 pt-6">
        {list}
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
        <ConfirmNote
          title={t("title")}
          body={t("body")}
          confirmLabel={t("discard")}
          stayLabel={t("keep")}
          danger
          onConfirm={leave}
          onStay={() => setAsking(false)}
        />
      )}
      </BoardDeletionProvider>
    </CompletionProvider>
  );
}
