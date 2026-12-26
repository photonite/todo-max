"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { boardSharingOrder, saveBoardSharing, type BoardSharingChoice } from "../../../lib/form-operations/board-sharing-client";
import { useOperationOwner, useOperations } from "@/app/_components/saving/operation-provider";

export function useBoardSharingChoice(boardId: string, active: () => boolean) {
  const t = useTranslations("boards");
  const operationsText = useTranslations("formOperations");
  const locale = useLocale();
  const owner = useOperationOwner();
  const operations = useOperations();
  const router = useRouter();
  const scope = `board-sharing:${boardId}:choice`;
  const pending = operations.some((operation) => operation.scope === scope
    && (operation.status === "pending" || operation.status === "unknown"));
  const uncertain = operations.some((operation) => operation.scope === scope && operation.status === "unknown");

  function save(setting: BoardSharingChoice["setting"], value: boolean) {
    const snapshot: BoardSharingChoice = {
      kind: "board-sharing-choice", board: boardId, setting, value: value ? "true" : "false",
    };
    const operation = owner.start({
      scope,
      label: t(setting === "order" ? "togetherOrder" : "togetherStyling"),
      snapshot,
      order: boardSharingOrder(snapshot),
      repeatable: true,
      authenticationError: operationsText("authenticationError"),
      send: (token) => saveBoardSharing(snapshot, token, locale, {
        authentication: operationsText("authenticationError"), rejected: operationsText("retryFailed"),
      }),
    });
    void operation.settled.then((outcome) => {
      if (outcome.status === "succeeded" && !active()) router.refresh();
    });
  }
  return { save, pending, uncertain };
}
