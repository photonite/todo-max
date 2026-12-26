"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { saveBoardInvitation, type BoardInvitationDraft } from "../../../lib/form-operations/board-invitation-client";
import { useOperationOwner, useOperations } from "@/app/_components/saving/operation-provider";

export function useBoardInvitation({ boardId, scope, active, onShared, onSaved, onFailure }: {
  boardId: string; scope: string; active: () => boolean;
  onShared?: () => void; onSaved?: () => void; onFailure?: () => void;
}) {
  const t = useTranslations("boards");
  const operationsText = useTranslations("formOperations");
  const unsharedNotice = operationsText("invitationUnshared");
  const locale = useLocale();
  const owner = useOperationOwner();
  const operations = useOperations();
  const router = useRouter();
  const busy = useRef(false);
  const undelivered = useRef<number | null>(null);
  const [result, setResult] = useState<{ path: string; sent: boolean }>();
  const [error, setError] = useState<string>();
  const pending = operations.some((operation) => operation.scope === scope
    && (operation.status === "pending" || operation.status === "unknown"));
  const uncertain = operations.some((operation) => operation.scope === scope && operation.status === "unknown");

  function forgetLink() {
    if (undelivered.current !== null) {
      owner.addNotice(undelivered.current, unsharedNotice);
      undelivered.current = null;
    }
    setResult(undefined);
  }
  useLayoutEffect(() => () => {
    if (undelivered.current !== null) owner.addNotice(undelivered.current, unsharedNotice);
  }, [owner, unsharedNotice]);

  function send(email: string, shareFirst: boolean) {
    if (busy.current || pending) return false;
    if (!owner.getAccountId()) {
      setError(operationsText("authenticationError"));
      return false;
    }
    busy.current = true;
    setError(undefined);
    forgetLink();
    const snapshot: BoardInvitationDraft = { kind: "board-invitation", board: boardId, email, shareFirst: shareFirst ? "true" : "false" };
    const operation = owner.start({
      scope,
      label: `${t("shareByEmail")}: ${email}`,
      snapshot,
      authenticationError: operationsText("authenticationError"),
      send: (token, current) => saveBoardInvitation(snapshot, token, locale, () => active() && current(), current, {
        authentication: operationsText("authenticationError"),
        rejected: t("error"),
        invalid: t("inviteInvalid"),
        exists: t("inviteExists"),
        member: t("inviteMemberExists"),
        undelivered: operationsText("invitationUndelivered"),
      }, () => { if (active()) onShared?.(); }),
    });
    void operation.settled.then((outcome) => {
      if (outcome.status === "account-changed") return;
      if (outcome.status === "succeeded") {
        onSaved?.();
        if (active() && outcome.value.path) {
          if (!outcome.value.sent) undelivered.current = operation.id;
          setResult({ path: outcome.value.path, sent: outcome.value.sent });
        }
        router.refresh();
      } else if (active()) {
        setError(outcome.status === "failed" ? outcome.error : operationsText("unknown"));
        if (outcome.status === "failed") onFailure?.();
      }
      if (outcome.status !== "unknown") busy.current = false;
    });
    return true;
  }

  return { send, pending, uncertain, result, error, setError, clearResult: forgetLink };
}
