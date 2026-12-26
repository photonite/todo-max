"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { TodoSkeleton } from "@/app/_components/card/skeleton";

/**
 * A card whose save has not landed yet: its seeded screen stays up and the page asks again, for as long as the page that
 * wrote it still says (in a cookie) that the save is under way. A save that fails clears the cookie, and the page then says so.
 */
export function FreshWait({ id }: { id: string }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 1500);
    return () => clearInterval(timer);
  }, [router]);
  return <TodoSkeleton id={id} />;
}
