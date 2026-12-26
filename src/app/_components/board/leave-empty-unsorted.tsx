"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { boardHref, UNSORTED } from "../../../lib/todos/boards";

/**
 * Unsorted is only there while it has cards, so an empty one takes the person to the default board. Only while they are on it: when the
 * last card has just been put on a board from its own screen, that card stays open over Unsorted, and the board does not change under it.
 */
export function LeaveEmptyUnsorted() {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (pathname === boardHref(UNSORTED)) router.replace("/");
  }, [pathname, router]);
  return null;
}
