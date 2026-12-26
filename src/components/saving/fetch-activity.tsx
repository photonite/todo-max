"use client";

import { useLinkStatus } from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition } from "react";

type Tracked = {
  /** True once a fetch started by the person's own action has been going for more than 400ms. */
  loading: boolean;
  push: (href: string, options?: { scroll?: boolean }) => void;
  replace: (href: string, options?: { scroll?: boolean }) => void;
  refresh: () => void;
  track: () => () => void;
};

const idle: Tracked = { loading: false, push: () => {}, replace: () => {}, refresh: () => {}, track: () => () => {} };
const Context = createContext<Tracked>(idle);

export const FETCH_DELAY = 400;
/** Once the loading note appears, keep it visible at least this long so borderline fetches don't flicker. */
export const FETCH_MIN_MS = 500;

/**
 * Counts navigations and refreshes the person started themselves. Background refreshes (other people's changes) never pass through here,
 * so they stay silent. While one is slow, `html[data-fetching]` lets the content that will be replaced dim in place.
 */
export function FetchActivityProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isPending, start] = useTransition();
  // A pressed link is pending until its page arrives (see LinkPending).
  const [links, setLinks] = useState(0);
  // Pressing a link often closes the menu that held it, so a link is let go when the address changes, not when it unmounts.
  const here = `${usePathname()}?${useSearchParams().toString()}`;
  const [seen, setSeen] = useState(here);
  if (seen !== here) {
    setSeen(here);
    setLinks(0);
  }
  useEffect(() => {
    if (links === 0) return;
    const timer = setTimeout(() => setLinks(0), 30_000);
    return () => clearTimeout(timer);
  }, [links]);
  const busy = isPending || links > 0;
  const [slow, setSlow] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (busy) {
      if (slow) return;
      const timer = setTimeout(() => {
        shownAt.current = Date.now();
        setSlow(true);
      }, FETCH_DELAY);
      return () => clearTimeout(timer);
    }
    if (!slow) return;
    const left = Math.max(0, FETCH_MIN_MS - (Date.now() - shownAt.current));
    const timer = setTimeout(() => setSlow(false), left);
    return () => clearTimeout(timer);
  }, [busy, slow]);

  useEffect(() => {
    if (slow) document.documentElement.dataset.fetching = "";
    else delete document.documentElement.dataset.fetching;
    return () => { delete document.documentElement.dataset.fetching; };
  }, [slow]);

  const push = useCallback((href: string, options?: { scroll?: boolean }) => start(() => router.push(href, options)), [router]);
  const replace = useCallback((href: string, options?: { scroll?: boolean }) => start(() => router.replace(href, options)), [router]);
  const refresh = useCallback(() => start(() => router.refresh()), [router]);
  const track = useCallback(() => { setLinks((n) => n + 1); return () => setLinks((n) => n - 1); }, []);
  const value = useMemo(() => ({ loading: slow, push, replace, refresh, track }), [slow, push, replace, refresh, track]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useTracked = () => useContext(Context);

/** A router whose navigations and refreshes count as the person's own fetches. Outside the provider it does nothing, so tests that render a component alone must mock it. */
export function useTrackedRouter() {
  const { push, replace, refresh } = useContext(Context);
  return useMemo(() => ({ push, replace, refresh }), [push, replace, refresh]);
}

/** Put inside a `<Link>`: while that link is pending, a slow wait shows the loading note. */
export function LinkPending() {
  const { pending } = useLinkStatus();
  const { track } = useContext(Context);
  const release = useRef<(() => void) | undefined>(undefined);
  // No cleanup on unmount: the provider lets go when the address changes.
  useEffect(() => {
    if (pending && !release.current) release.current = track();
    else if (!pending && release.current) { release.current(); release.current = undefined; }
  }, [pending, track]);
  return null;
}

/** Put inside a loading fallback: while it is on screen the page is still arriving, so a slow wait shows the loading note. */
export function Fetching() {
  const { track } = useContext(Context);
  useEffect(() => track(), [track]);
  return null;
}

/** Counts as the person's own fetch while `pending` is true, so a slow one shows the loading note. */
export function useTrackPending(pending: boolean) {
  const { track } = useContext(Context);
  useEffect(() => (pending ? track() : undefined), [pending, track]);
}

/** A transition (typically a server action) that counts as the person's own fetch while it runs. */
export function useTrackedTransition() {
  const [pending, start] = useTransition();
  useTrackPending(pending);
  return [pending, start] as const;
}

/** For a link that closes its own menu when pressed, so a `LinkPending` inside it would unmount first: call the result on press; the provider lets go when the address changes. */
export function useTrackNavigation() {
  return useContext(Context).track;
}
