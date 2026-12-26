"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { postTrackedSave } from "../../../lib/form-operations/client-request";
import type { RecoverySnapshot } from "../../../lib/form-operations/operation-owner";
import { useOperationOwner, useOperations } from "./operation-provider";

export function useTrackedAction(scopePrefix: string, active: () => boolean = () => true) {
  const locale = useLocale();
  const operationsText = useTranslations("formOperations");
  const router = useRouter();
  const owner = useOperationOwner();
  const operations = useOperations();
  const busy = useRef(new Set<string>());
  const [error, setError] = useState<string>();

  function run({
    key,
    label,
    path,
    fields = {},
    snapshot,
    order,
    rejected,
    repeatable,
    refresh = true,
    onSuccess,
  }: {
    key: string;
    label: string;
    path: string;
    fields?: Record<string, string>;
    snapshot?: RecoverySnapshot;
    order?: string;
    /** Safe to run again: the same request ends in the same state. */
    repeatable?: boolean;
    /** Refresh the current route once the last pending save in this scope succeeds. */
    refresh?: boolean;
    rejected: string;
    onSuccess?: (value: unknown) => void;
  }) {
    const scope = `${scopePrefix}:${key}`;
    if (!order && (busy.current.has(key) || owner.getSnapshot().some((operation) => operation.scope === scope
      && (operation.status === "pending" || operation.status === "unknown")))) return false;
    busy.current.add(key);
    setError(undefined);
    const body = new FormData();
    for (const [name, value] of Object.entries(fields)) body.set(name, value);
    const operation = owner.start({
      scope,
      label,
      snapshot,
      order,
      repeatable,
      authenticationError: operationsText("authenticationError"),
      send: async (token) => {
        const response = await postTrackedSave(path, token, locale, body);
        if (response.status === 401) return { status: "failed", error: operationsText("authenticationError") };
        if (response.status >= 400 && response.status < 500) return { status: "failed", error: rejected };
        if (!response.ok) return { status: "unknown" };
        const result: unknown = await response.json();
        if (!result || typeof result !== "object" || Array.isArray(result)) return { status: "unknown" };
        return { status: "succeeded", value: result };
      },
    });
    void operation.settled.then((outcome) => {
      busy.current.delete(key);
      if (outcome.status === "account-changed") return;
      if (outcome.status === "succeeded") {
        if (refresh && !owner.getSnapshot().some((o) => o.scope === scope && o.status === "pending")) router.refresh();
        if (active()) onSuccess?.(outcome.value);
      } else if (active()) {
        setError(outcome.status === "failed" ? outcome.error : operationsText("unknown"));
      }
    });
    return true;
  }

  const pending = (key: string) => operations.some((operation) => operation.scope === `${scopePrefix}:${key}`
    && (operation.status === "pending" || operation.status === "unknown"));
  const uncertain = (key: string) => operations.some((operation) => operation.scope === `${scopePrefix}:${key}`
    && operation.status === "unknown");

  return { run, pending, uncertain, error, clearError: () => setError(undefined), setError };
}
