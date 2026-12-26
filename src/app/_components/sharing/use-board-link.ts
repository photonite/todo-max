"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { saveBoardLink } from "../../../lib/form-operations/board-link-client";
import { useOperationOwner, useOperations } from "@/app/_components/saving/operation-provider";

export function useBoardLink({ boardId, active, onShared }: {
  boardId: string; active: () => boolean; onShared: () => void;
}) {
  const t = useTranslations("boards");
  const operationsText = useTranslations("formOperations");
  const locale = useLocale();
  const owner = useOperationOwner();
  const operations = useOperations();
  const router = useRouter();
  const busy = useRef(false);
  const [link, setLink] = useState<string>();
  const [error, setError] = useState<string>();
  const scope = `board-sharing:${boardId}:link`;
  const pending = operations.some((operation) => operation.scope === scope
    && (operation.status === "pending" || operation.status === "unknown"));
  const uncertain = operations.some((operation) => operation.scope === scope && operation.status === "unknown");

  function create(shareFirst: boolean) {
    if (busy.current || pending) return;
    if (!owner.getAccountId()) {
      setError(operationsText("authenticationError"));
      return;
    }
    busy.current = true;
    setError(undefined);
    setLink(undefined);
    const operation = owner.start({
      scope,
      label: t("shareByLink"),
      authenticationError: operationsText("authenticationError"),
      send: (token, current) => saveBoardLink(boardId, shareFirst, token, locale, () => active() && current(), current, {
        authentication: operationsText("authenticationError"),
        rejected: t("error"),
        unavailable: operationsText("linkUnavailable"),
      }, () => { if (active()) onShared(); }),
    });
    void operation.settled.then((outcome) => {
      if (outcome.status === "account-changed") return;
      if (outcome.status === "succeeded") {
        if (active() && outcome.value) setLink(outcome.value);
        router.refresh();
      } else if (active()) {
        setError(outcome.status === "failed" ? outcome.error : operationsText("unknown"));
      }
      if (outcome.status !== "unknown") busy.current = false;
    });
  }

  return { create, pending, uncertain, link, error, clear: () => setLink(undefined) };
}
