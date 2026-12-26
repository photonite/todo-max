"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { postTrackedSave } from "../../../lib/form-operations/client-request";
import { useOperationOwner, useOperations } from "@/app/_components/saving/operation-provider";

export function useBoardSharingAction(boardId: string, active: () => boolean) {
  const t = useTranslations("boards");
  const operationsText = useTranslations("formOperations");
  const locale = useLocale();
  const owner = useOperationOwner();
  const operations = useOperations();
  const router = useRouter();
  const busy = useRef(new Set<string>());
  const [error, setError] = useState<string>();
  const scope = (key: string) => `board-sharing:${boardId}:action:${key}`;
  const pending = (key: string) => operations.some((operation) => operation.scope === scope(key)
    && (operation.status === "pending" || operation.status === "unknown"));
  const pendingAny = operations.some((operation) => operation.scope.startsWith(scope(""))
    && (operation.status === "pending" || operation.status === "unknown"));
  const uncertain = operations.some((operation) => operation.scope.startsWith(scope("")) && operation.status === "unknown");

  function run(key: string, label: string, path: string, fields: Record<string, string>, onSaved?: () => void) {
    if (busy.current.has(key) || owner.getSnapshot().some((operation) => operation.scope === scope(key)
      && (operation.status === "pending" || operation.status === "unknown"))) return;
    busy.current.add(key);
    setError(undefined);
    const operation = owner.start({
      scope: scope(key),
      label,
      authenticationError: operationsText("authenticationError"),
      send: async (token) => {
        const body = new FormData();
        for (const [name, value] of Object.entries(fields)) body.set(name, value);
        const response = await postTrackedSave(path, token, locale, body);
        if (response.status === 401) return { status: "failed", error: operationsText("authenticationError") };
        if (response.status >= 400 && response.status < 500) return { status: "failed", error: t("error") };
        if (!response.ok) return { status: "unknown" };
        const result: unknown = await response.json();
        if (!result || typeof result !== "object" || Array.isArray(result)) return { status: "unknown" };
        return { status: "succeeded", value: undefined };
      },
    });
    void operation.settled.then((outcome) => {
      if (outcome.status === "account-changed") return;
      if (outcome.status === "succeeded") {
        if (active()) onSaved?.();
        router.refresh();
      } else if (active()) {
        setError(outcome.status === "failed" ? outcome.error : operationsText("unknown"));
      }
      if (outcome.status !== "unknown") busy.current.delete(key);
    });
  }

  return { run, pending, pendingAny, uncertain, error };
}
