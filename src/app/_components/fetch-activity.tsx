"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useTransition } from "react";

type Tracked = {
  /** True once a fetch started by the person's own action has been going for more than 400ms. */
  loading: boolean;
  push: (href: string, options?: { scroll?: boolean }) => void;
  replace: (href: string, options?: { scroll?: boolean }) => void;
  refresh: () => void;
};

const idle: Tracked = { loading: false, push: () => {}, replace: () => {}, refresh: () => {} };
const Context = createContext<Tracked>(idle);

export const FETCH_DELAY = 400;

/**
 * Counts navigations and refreshes the person started themselves. Background refreshes (other people's changes) never pass through here,
 * so they stay silent. While one is slow, `html[data-fetching]` lets the content that will be replaced dim in place.
 */
export function FetchActivityProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [isPending, start] = useTransition();
  // A link click leaves through Next's own transition, so it is noted until the address changes.
  const [left, setLeft] = useState<string>();
  const here = `${pathname}?${search}`;
  const navigating = left !== undefined && left === here;
  const busy = isPending || navigating;
  const [slow, setSlow] = useState(false);
  if (!busy && slow) setSlow(false);

  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setSlow(true), FETCH_DELAY);
    return () => clearTimeout(timer);
  }, [busy]);

  useEffect(() => {
    if (!navigating) return;
    // A click that never changes the address must not leave the indicator on.
    const timer = setTimeout(() => setLeft(undefined), 15_000);
    return () => clearTimeout(timer);
  }, [navigating]);

  useEffect(() => {
    function click(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin) return;
      const next = `${url.pathname}?${url.searchParams.toString()}`;
      if (next === `${location.pathname}?${new URLSearchParams(location.search).toString()}`) return;
      setLeft(`${location.pathname}?${new URLSearchParams(location.search).toString()}`);
    }
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, []);

  useEffect(() => {
    if (slow) document.documentElement.dataset.fetching = "";
    else delete document.documentElement.dataset.fetching;
    return () => { delete document.documentElement.dataset.fetching; };
  }, [slow]);

  const push = useCallback((href: string, options?: { scroll?: boolean }) => start(() => router.push(href, options)), [router]);
  const replace = useCallback((href: string, options?: { scroll?: boolean }) => start(() => router.replace(href, options)), [router]);
  const refresh = useCallback(() => start(() => router.refresh()), [router]);
  const value = useMemo(() => ({ loading: slow, push, replace, refresh }), [slow, push, replace, refresh]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useTracked = () => useContext(Context);

/** A router whose navigations and refreshes count as the person's own fetches. Outside the provider it does nothing, so tests that render a component alone must mock it. */
export function useTrackedRouter() {
  const { push, replace, refresh } = useContext(Context);
  return useMemo(() => ({ push, replace, refresh }), [push, replace, refresh]);
}
