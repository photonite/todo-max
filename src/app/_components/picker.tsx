"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import styles from "./picker.module.css";

/** A panel opened from a row of a menu: the menu closes, and the panel opens by the button that opened the menu, which is named `anchor`. */
export type OpenedFrom = { menu: string; anchor: string };
/** What a button needs to open `panel`: by itself, or, from a menu, by closing the menu first (a panel inside a menu would close with it). */
export const opening = (panel: string, from?: OpenedFrom) => from
  ? { "aria-haspopup": "dialog" as const, onClick: () => openFromMenu(panel, from) }
  : { popoverTarget: panel };

/**
 * The row that was pressed is hidden with its menu, so the focus goes into the panel, and when the panel closes back to the button
 * that opened the menu: where a keyboard or a screen reader was, as with a panel opened by its own button.
 */
function openFromMenu(panel: string, from: OpenedFrom) {
  document.getElementById(from.menu)?.hidePopover();
  const shown = document.getElementById(panel);
  if (!shown) return;
  shown.showPopover();
  shown.querySelector<HTMLElement>("button:not(:disabled), [href], input:not([tabindex='-1']), select, textarea")?.focus();
  const closed = (event: Event) => {
    if ((event as ToggleEvent).newState !== "closed") return;
    shown.removeEventListener("toggle", closed);
    const at = document.activeElement;
    if (!at || at === document.body || shown.contains(at)) document.querySelector<HTMLElement>(`[popovertarget="${from.menu}"]`)?.focus();
  };
  shown.addEventListener("toggle", closed);
}
export const anchoredTo = (from?: OpenedFrom) => (from ? ({ positionAnchor: from.anchor } as React.CSSProperties) : undefined);

/** The panel of a row of a menu, put beside the menu, not in it: what is in a closed menu is hidden, an open panel too. */
export function Hosted({ from, children }: { from?: OpenedFrom; children: React.ReactNode }) {
  const menu = from?.menu;
  // Read from the page once it is there: the menu is in the same render, so it is found after it.
  const host = useSyncExternalStore(() => () => {}, () => (menu ? document.getElementById(menu)?.parentElement ?? null : null), () => null);
  if (!from) return children;
  return host ? createPortal(children, host) : null;
}

export function Picker({ id, className = "", ...props }: Omit<React.ComponentPropsWithRef<"div">, "id" | "popover"> & { id: string }) {
  useEffect(() => {
    let cleanupClick: (() => void) | undefined;

    function dismiss(event: PointerEvent) {
      const panel = document.getElementById(id);
      if (!panel?.matches(":popover-open")) return;
      const bounds = panel.getBoundingClientRect();
      const inside = event.composedPath().includes(panel)
        && event.clientX >= bounds.left && event.clientX <= bounds.right
        && event.clientY >= bounds.top && event.clientY <= bounds.bottom;
      if (inside) return;

      event.preventDefault();
      event.stopImmediatePropagation();
      panel.hidePopover();

      cleanupClick?.();
      const swallow = (click: MouseEvent) => {
        click.preventDefault();
        click.stopImmediatePropagation();
        cleanupClick?.();
      };
      let timer: number | undefined;
      const swallowUp = (up: PointerEvent) => {
        if (up.pointerId !== event.pointerId) return;
        up.preventDefault();
        up.stopImmediatePropagation();
        timer = window.setTimeout(() => cleanupClick?.(), 1000);
      };
      const cancel = (cancelled: PointerEvent) => {
        if (cancelled.pointerId === event.pointerId) cleanupClick?.();
      };
      cleanupClick = () => {
        window.clearTimeout(timer);
        document.removeEventListener("click", swallow, true);
        document.removeEventListener("pointerup", swallowUp, true);
        document.removeEventListener("pointercancel", cancel, true);
        cleanupClick = undefined;
      };
      document.addEventListener("click", swallow, true);
      document.addEventListener("pointerup", swallowUp, true);
      document.addEventListener("pointercancel", cancel, true);
    }

    document.addEventListener("pointerdown", dismiss, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss, true);
      cleanupClick?.();
    };
  }, [id]);

  return <div id={id} popover="auto" className={`${styles.picker} ${className}`} {...props} />;
}
