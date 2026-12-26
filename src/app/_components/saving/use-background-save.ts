"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import type { SaveOutcome, StartOptions } from "../../../lib/form-operations/operation-owner";
import { useTrackedRouter } from "./fetch-activity";
import { useOperationOwner } from "./operation-provider";

/**
 * Starts a save that goes on in the background. Unlike a server action it does not make other actions and page changes wait for it.
 * When the last one of its kind lands the page is brought up to date quietly; one that does not succeed refreshes it to what is true.
 */
export function useBackgroundSave() {
  const owner = useOperationOwner();
  const quiet = useRouter();
  const router = useTrackedRouter();
  return useCallback(<T,>({ after, refresh = true, ...options }: StartOptions<T> & { refresh?: boolean; after?: (result: SaveOutcome<T> | { status: "account-changed" }) => void }) => {
    const operation = owner.start(options);
    void operation.settled.then((result) => {
      if (result.status === "succeeded") {
        if (refresh && !owner.getSnapshot().some((o) => o.scope === options.scope && o.status === "pending")) quiet.refresh();
      } else if (result.status === "failed" || result.status === "unknown") {
        router.refresh();
      }
      after?.(result);
    });
    return operation;
  }, [owner, quiet, router]);
}
