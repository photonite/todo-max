"use client";

import { useTrackedRouter } from "./fetch-activity";
import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { primary, secondary } from "./buttons";
import { CloseTo, CloseTodo, HomeTo, RESET_TODO, SETTLE_TODO } from "./close-todo";
import { CompletionProvider } from "./completion";
import { Sheet, useSheet } from "./sheet";
import { hasUnsaved } from "./unsaved";
import { useTranslations } from "next-intl";
import { useOperationOwner } from "./operation-provider";

/** As long as the closing animation in globals.css. */
const CLOSING_MS = 200;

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
      <main inert={open} className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-6 px-4 pt-6">
        {list}
      </main>
      <aside
        data-testid="detail"
        onClick={(e) => {
          if (e.target === e.currentTarget) request(true);
        }}
        className={open ? `${closing ? "detail-closing " : ""}fixed inset-0 z-30 overflow-y-auto overscroll-contain bg-background lg:flex lg:items-start lg:justify-center lg:bg-black/45 lg:px-4 lg:py-16` : "hidden"}
      >
        <CloseTo value={setDestination}>
          <HomeTo value={setHome}>
            <CloseTodo value={close}>{children}</CloseTodo>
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
    </CompletionProvider>
  );
}
