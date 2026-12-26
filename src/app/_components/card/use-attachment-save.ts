"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { saveAttachment, type AttachmentDraft } from "../../../lib/form-operations/attachment-client";
import { useOperationOwner, useOperations } from "@/app/_components/saving/operation-provider";

export function useAttachmentSave({ todoId, captureActive, onSaved, onOperationSaved }: {
  todoId: string; captureActive: () => () => boolean; onSaved: () => void; onOperationSaved?: () => void;
}) {
  const t = useTranslations("attach");
  const operationsText = useTranslations("formOperations");
  const locale = useLocale();
  const owner = useOperationOwner();
  const operations = useOperations();
  const router = useRouter();
  const busy = useRef(false);
  const [error, setError] = useState<string>();
  const scope = `todo:${todoId}:attachment`;
  const pending = operations.some((operation) => operation.scope === scope
    && (operation.status === "pending" || operation.status === "unknown"));
  const uncertain = operations.some((operation) => operation.scope === scope && operation.status === "unknown");

  function save(files: { name: string; url: string }[]) {
    if (!files.length || busy.current || owner.getSnapshot().some((operation) => operation.scope === scope
      && (operation.status === "pending" || operation.status === "unknown"))) return;
    busy.current = true;
    setError(undefined);
    const active = captureActive();
    const started = files.map((file) => {
      const snapshot: AttachmentDraft = { kind: "attachment", todo: todoId, name: file.name, url: file.url };
      return owner.start({
        scope,
        label: file.name ? `${t("attachLink")}: ${file.name}` : t("attachLink"),
        snapshot,
        order: scope,
        authenticationError: operationsText("authenticationError"),
        send: (token) => saveAttachment(snapshot, token, locale, {
          authentication: operationsText("authenticationError"), rejected: t("couldnt"),
        }),
      });
    });
    void Promise.all(started.map((operation) => operation.settled)).then((results) => {
      if (results.some((result) => result.status === "account-changed")) return;
      const failed = results.find((result) => result.status === "failed");
      if (results.every((result) => result.status === "succeeded")) {
        onOperationSaved?.();
        if (active()) onSaved();
        router.refresh();
      } else {
        if (results.some((result) => result.status === "succeeded")) router.refresh();
        if (active()) {
          setError(failed?.status === "failed" ? failed.error : operationsText("unknown"));
        }
      }
      if (!results.some((result) => result.status === "unknown")) busy.current = false;
    });
  }
  return { save, pending, uncertain, error, clearError: () => setError(undefined) };
}
