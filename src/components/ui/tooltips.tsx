"use client";

import { useEffect } from "react";

/** How long the pointer has to rest before a tooltip appears. */
const DELAY = 450;
/** After one closes, the next opens at once for this long, so moving along a row reads smoothly. */
const WARM = 300;
const GAP = 6;
const EDGE = 8;

/**
 * One tooltip for the whole app, shown for any element with `data-tooltip`. It lives in the
 * top layer, so no container clips it and nothing the control does (tilting, fading) affects it.
 * The control's own aria-label is its accessible name; this is only the visible copy.
 */
export function Tooltips() {
  useEffect(() => {
    const tip = document.createElement("div");
    tip.className = "tooltip";
    tip.popover = "manual";
    tip.setAttribute("aria-hidden", "true");
    tip.dataset.tooltipLayer = "";
    document.body.append(tip);

    let target: HTMLElement | null = null;
    /** Pressed or dismissed: stays quiet until the pointer or focus moves elsewhere. */
    let muted: HTMLElement | null = null;
    let timer = 0;
    let closedAt = -Infinity;
    let watcher = 0;

    const find = (node: EventTarget | null) =>
      node instanceof Element ? node.closest<HTMLElement>("[data-tooltip]") : null;

    function place(el: HTMLElement) {
      const at = el.getBoundingClientRect();
      const { offsetWidth: w, offsetHeight: h } = tip;
      const x = at.left + (at.width - w) / 2;
      let y = at.top - GAP - h;
      if (y < EDGE) y = at.bottom + GAP;
      tip.style.left = `${Math.round(Math.max(EDGE, Math.min(x, window.innerWidth - w - EDGE)))}px`;
      tip.style.top = `${Math.round(Math.max(EDGE, y))}px`;
    }

    function hide() {
      clearTimeout(timer);
      cancelAnimationFrame(watcher);
      if (tip.matches(":popover-open")) {
        tip.hidePopover();
        closedAt = performance.now();
      }
      target = null;
    }

    // A control can disappear or move under an open tooltip (a live update, a closing panel).
    function watch() {
      if (!target?.isConnected || !target.getClientRects().length) return hide();
      place(target);
      watcher = requestAnimationFrame(watch);
    }

    function show(el: HTMLElement) {
      const text = el.dataset.tooltip;
      if (!text || !el.isConnected) return;
      tip.textContent = text;
      tip.showPopover();
      watch();
    }

    function aim(el: HTMLElement | null, immediately: boolean) {
      if (el === target || (el && el === muted)) return;
      muted = null;
      const wasOpen = tip.matches(":popover-open");
      hide();
      if (!el) return;
      target = el;
      if (immediately || wasOpen || performance.now() - closedAt < WARM) show(el);
      else timer = window.setTimeout(() => show(el), DELAY);
    }

    function dismiss() {
      muted = target;
      hide();
    }

    // Only a pointer that moves asks for a tooltip. A control that appears under a resting
    // pointer (Cancel replaced by a color swatch, say) gets `pointerover` but no movement.
    let at = "";
    const onMove = (e: PointerEvent) => {
      const now = `${e.clientX},${e.clientY}`;
      if (e.pointerType === "touch" || now === at) return;
      at = now;
      aim(find(e.target), false);
    };
    const onLeave = () => {
      muted = null;
      hide();
    };
    const onDown = (e: PointerEvent) => {
      hide();
      at = `${e.clientX},${e.clientY}`;
      muted = find(e.target);
    };
    const onFocus = (e: FocusEvent) => {
      const el = find(e.target);
      if (el && e.target instanceof Element && e.target.matches(":focus-visible")) {
        const focused = e.target;
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          if (document.activeElement === focused) aim(el, true);
        }, 0);
      }
    };
    const onBlur = () => hide();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") dismiss();
    };

    const on = { capture: true } as const;
    document.addEventListener("pointermove", onMove, on);
    document.addEventListener("pointerdown", onDown, on);
    document.addEventListener("focusin", onFocus, on);
    document.addEventListener("focusout", onBlur, on);
    document.addEventListener("keydown", onKey, on);
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      hide();
      tip.remove();
      document.removeEventListener("pointermove", onMove, on);
      document.removeEventListener("pointerdown", onDown, on);
      document.removeEventListener("focusin", onFocus, on);
      document.removeEventListener("focusout", onBlur, on);
      document.removeEventListener("keydown", onKey, on);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);
  return null;
}
