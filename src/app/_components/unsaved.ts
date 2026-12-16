"use client";

import { useLayoutEffect, useRef } from "react";

const checks = new Set<() => boolean>();

/** Whether any form on screen holds something that closing it would lose. */
export const hasUnsaved = () => [...checks].some((check) => check());

/** Counts a form as unsaved while `dirty` says so. A layout effect, so a route Next is keeping hidden doesn't count. */
export function useUnsaved(dirty: () => boolean) {
  const latest = useRef(dirty);
  useLayoutEffect(() => {
    latest.current = dirty;
  });
  useLayoutEffect(() => {
    const check = () => latest.current();
    checks.add(check);
    return () => {
      checks.delete(check);
    };
  }, []);
}
