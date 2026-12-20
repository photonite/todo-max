"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { primary, secondary } from "./buttons";
import { useOperationOwner } from "./operation-provider";
import { Sheet } from "./sheet";

type Transition = "sign-out" | "switch-todo" | "switch-board";

export function AccountTransitionForm({
  action,
  transition,
  token,
  className,
  children,
  onSuccess,
}: {
  action: () => Promise<void>;
  transition: Transition;
  token?: string;
  className: string;
  children: React.ReactNode;
  onSuccess?: () => void;
}) {
  const t = useTranslations("accountTransition");
  const owner = useOperationOwner();
  const busy = useRef(false);
  const [asking, setAsking] = useState(false);
  const [pending, setPending] = useState(false);
  const [uncertain, setUncertain] = useState(false);

  async function proceed() {
    if (busy.current) return;
    busy.current = true;
    setAsking(false);
    setPending(true);
    owner.beginAccountTransition();
    try {
      const body = new FormData();
      if (token) body.set("token", token);
      const response = await fetch(`/api/account/${transition}`, { method: "POST", credentials: "same-origin", body });
      if (!response.ok) throw new Error("Account transition failed.");
      const result: unknown = await response.json();
      const expected = transition === "sign-out" ? "/login"
        : transition === "switch-todo" ? `/s/${encodeURIComponent(token ?? "")}`
          : `/board-invite/${encodeURIComponent(token ?? "")}`;
      if (!result || typeof result !== "object" || !("destination" in result) || result.destination !== expected) {
        throw new Error("Invalid account transition response.");
      }
      onSuccess?.();
      window.location.assign(expected);
    } catch (error) {
      console.error("Could not confirm the account transition.", error);
      setUncertain(true);
      setPending(false);
    }
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || uncertain) return;
    if (owner.getSnapshot().some((operation) => operation.status !== "succeeded")) {
      setAsking(true);
      return;
    }
    void proceed();
  }

  return (
    <>
      <form action={action} onSubmit={submit}>
        <button className={className} disabled={pending || uncertain}>{children}</button>
      </form>
      {uncertain && createPortal(
        <div role="alert" className="fixed bottom-5 start-4 z-50 max-w-sm rounded-xl border border-foreground/15 bg-surface p-4 text-sm shadow-lg">
          <p>{t("uncertain")}</p>
          <button type="button" className="underline" onClick={() => window.location.reload()}>{t("reload")}</button>
        </div>,
        document.body,
      )}
      {asking && createPortal(
        <Sheet title={t("title")} onClose={() => setAsking(false)}>
          <p className="mb-4 text-sm">{t("body")}</p>
          <div className="flex justify-end gap-2">
            <button type="button" className={secondary} onClick={() => void proceed()}>{t("continue")}</button>
            <button type="button" className={primary} data-autofocus onClick={() => setAsking(false)}>{t("stay")}</button>
          </div>
        </Sheet>,
        document.body,
      )}
    </>
  );
}
