"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useOperationOwner } from "@/app/_components/saving/operation-provider";
import { useTrackedAction } from "@/app/_components/saving/use-tracked-action";

const primary = "w-full rounded-lg bg-foreground px-4 py-2.5 font-medium text-background hover:opacity-90 disabled:opacity-50";
const secondary = "w-full rounded-lg border border-foreground/20 px-4 py-2.5 font-medium hover:bg-foreground/5 disabled:opacity-50";

export function Respond({
  token,
  kind,
  userId,
  declining = false,
}: {
  token: string;
  kind: "todo" | "board";
  userId: string;
  declining?: boolean;
}) {
  const t = useTranslations(kind === "todo" ? "respond" : "boardInvite");
  const c = useTranslations("common");
  const router = useRouter();
  const owner = useOperationOwner();
  useLayoutEffect(() => { owner.initializeAccount(userId); }, [owner, userId]);
  const action = useTrackedAction(`share-response:${kind}:${token}`);
  const [confirming, setConfirming] = useState(kind === "todo" && declining);
  const pending = action.pending("accept") || action.pending("reject");

  function send(accept: boolean) {
    const key = accept ? "accept" : "reject";
    const path = kind === "todo"
      ? `/api/form-saves/shares/todo/${accept ? "accept" : "reject"}`
      : `/api/form-saves/shares/board/${accept ? "accept" : "decline"}`;
    const label = accept ? t("accept") : t(kind === "todo" ? "reject" : "decline");
    action.run({
      key,
      label,
      path,
      fields: { token },
      rejected: c("tryAgain"),
      refresh: false,
      onSuccess: (value) => {
        if (value && typeof value === "object" && "destination" in value && typeof value.destination === "string") {
          router.push(value.destination);
        } else {
          router.push("/");
        }
      },
    });
  }

  if (confirming) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-sm">{t("rejectAsk")}</p>
        <button type="button" className={`${secondary} text-danger`} disabled={pending} onClick={() => send(false)}>{t("yesReject")}</button>
        <button type="button" className={secondary} disabled={pending} onClick={() => setConfirming(false)}>{c("cancel")}</button>
        {action.error && <p role="alert" className="text-sm text-danger">{action.error}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" className={primary} disabled={pending} onClick={() => send(true)}>{t("accept")}</button>
      <button
        type="button"
        className={secondary}
        disabled={pending}
        onClick={() => (kind === "todo" ? setConfirming(true) : send(false))}
      >
        {t(kind === "todo" ? "reject" : "decline")}
      </button>
      {action.error && <p role="alert" className="text-sm text-danger">{action.error}</p>}
    </div>
  );
}
