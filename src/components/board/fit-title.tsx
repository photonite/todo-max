"use client";

import { createElement, useLayoutEffect, useRef, type ReactNode } from "react";

/** The size a title never shrinks below to fit its words. */
export const FLOOR = 14;

/** The words a line can break between: the longest of them decides whether a title fits. */
export function words(text: string): string[] {
  return text.split(/[\s\-]+/).filter(Boolean);
}

/** The font size that makes the longest word, `longest` wide at `base`, fit in `width`: the base while it fits, never under the floor. */
export function fitSize(longest: number, width: number, base: number, floor = FLOOR): number {
  if (longest <= width || width <= 0) return base;
  return Math.min(base, Math.max(floor, (base * width) / longest));
}

let canvas: CanvasRenderingContext2D | null | undefined;

function widest(text: string, style: CSSStyleDeclaration): number {
  canvas ??= document.createElement("canvas").getContext("2d");
  if (!canvas) return 0;
  canvas.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  return Math.max(0, ...words(text).map((word) => canvas!.measureText(word).width));
}

/**
 * Keeps a title's size while every word fits the width it has, and shrinks it just enough for the longest word when one
 * does not, down to the floor. Only a word that still does not fit then breaks in the middle.
 */
export function useFitTitle<T extends HTMLElement>(text: string, floor = FLOOR) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let seen = -1;
    const fit = () => {
      el.style.fontSize = "";
      el.style.lineHeight = "";
      const style = getComputedStyle(el);
      const width = el.clientWidth;
      if (!width) return;
      const base = parseFloat(style.fontSize);
      const size = fitSize(widest(text, style) * 1.04, width, base, floor);
      if (size < base) {
        el.style.lineHeight = `${(parseFloat(style.lineHeight) || base * 1.25) * (size / base)}px`;
        el.style.fontSize = `${size}px`;
      }
    };
    fit();
    const watch = new ResizeObserver(() => {
      const width = el.clientWidth;
      if (width === seen) return;
      seen = width;
      fit();
    });
    seen = el.clientWidth;
    watch.observe(el);
    // The measuring needs the handwriting font, so it is done again when it has loaded.
    let live = true;
    const loaded = () => { if (live) fit(); };
    void document.fonts?.ready.then(loaded);
    document.fonts?.addEventListener("loadingdone", loaded);
    return () => { live = false; watch.disconnect(); document.fonts?.removeEventListener("loadingdone", loaded); };
  }, [text, floor]);
  return ref;
}

/** An element holding a title, whose size follows `useFitTitle`. */
export function Fit({ as = "span", text, children, ...rest }: { as?: "span" | "h2"; text: string; children: ReactNode } & React.HTMLAttributes<HTMLElement> & { "data-testid"?: string }) {
  const ref = useFitTitle<HTMLElement>(text);
  return createElement(as, { ref, ...rest }, children);
}
