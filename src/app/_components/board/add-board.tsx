"use client";

import { useTrackedRouter } from "@/app/_components/saving/fetch-activity";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { boardHref, isBoardId, isSurface, isTint, type Board } from "../../../lib/todos/boards";
import { COLORS, isColor } from "../../../lib/todos/notes";
import { postTrackedSave } from "../../../lib/form-operations/client-request";
import type { RecoverySnapshot } from "../../../lib/form-operations/operation-owner";
import { primary } from "@/app/_components/ui/buttons";
import { Sheet, SheetCloseButton } from "@/app/_components/ui/sheet";
import { ImportButton } from "@/app/_components/transfer/import-panel";
import { useOperationOwner } from "@/app/_components/saving/operation-provider";
import { BoardNameInput, BoardStyleControl, PreviewNotes } from "./board-style-fields";

/** A new board, made like an edited one: a name and how it looks, with a preview. Adding takes the person to the new board. */
type BoardDraft = { name: string; color: Board["color"]; surface: Board["surface"]; tint: Board["tint"] };

export function boardDraft(snapshot: RecoverySnapshot | undefined): BoardDraft | null {
  if (!snapshot || snapshot.kind !== "board-create" || typeof snapshot.name !== "string" || typeof snapshot.color !== "string"
    || !isColor(snapshot.color) || !isSurface(snapshot.surface) || !isTint(snapshot.tint)) return null;
  return { name: snapshot.name, color: snapshot.color, surface: snapshot.surface, tint: snapshot.tint };
}

function AddBoard({ taken, initial, scope, active, onSaved, onClose, onSuccess }: {
  taken: Board["color"][]; initial?: BoardDraft; scope: string; active: React.RefObject<boolean>;
  onSaved: () => void; onClose: () => void; onSuccess: () => void;
}) {
  const t = useTranslations("boards");
  const operationsText = useTranslations("formOperations");
  const locale = useLocale();
  const owner = useOperationOwner();
  const router = useTrackedRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const nameField = useRef<HTMLInputElement>(null);
  // A color nobody uses yet, so boards are easy to tell apart, until one is picked.
  const [color, setColor] = useState<Board["color"]>(() => initial?.color ?? COLORS.find((c) => !taken.includes(c)) ?? COLORS[0]);
  const [surface, setSurface] = useState<Board["surface"]>(initial?.surface ?? "dots");
  const [tint, setTint] = useState<Board["tint"]>(initial?.tint ?? "natural");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const submitted = useRef<number | null>(null);
  const account = useRef(owner.getAccountId());
  useLayoutEffect(() => owner.subscribe(() => {
    if (submitted.current !== null && owner.getAccountId() !== account.current) onSuccess();
  }), [owner, onSuccess]);
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current || !name.trim()) return;
    if (!owner.getAccountId()) {
      setError(operationsText("authenticationError"));
      return;
    }
    busy.current = true;
    setPending(true);
    setError(undefined);
    const snapshot = { kind: "board-create", name, color, surface, tint };
    const operation = owner.start<string>({
      scope,
      label: `${t("newBoard")}: ${name.trim()}`,
      snapshot,
      authenticationError: operationsText("authenticationError"),
      send: async (token) => {
        const body = new FormData();
        body.set("name", name);
        body.set("color", color);
        body.set("surface", surface);
        body.set("tint", tint);
        const response = await postTrackedSave("/api/form-saves/boards", token, locale, body);
        if (!response.ok) {
          if (response.status === 401) return { status: "failed", error: operationsText("authenticationError") };
          if (response.status >= 400 && response.status < 500) return { status: "failed", error: t("error") };
          return { status: "unknown" };
        }
        const result: unknown = await response.json();
        if (!result || typeof result !== "object") return { status: "unknown" };
        if ("error" in result && typeof result.error === "string") return { status: "failed", error: result.error };
        if ("id" in result && isBoardId(result.id)) return { status: "succeeded", value: result.id };
        return { status: "unknown" };
      },
    });
    account.current = owner.getAccountId();
    submitted.current = operation.id;
    void operation.settled.then((result) => {
      if (result.status === "succeeded") {
        onSaved();
        if (active.current) {
          onSuccess();
          router.push(boardHref(result.value));
          router.refresh();
        } else {
          router.refresh();
        }
      } else if (active.current && result.status === "account-changed") {
        onSuccess();
      } else if (active.current && result.status !== "account-changed") {
        if (result.status === "failed") {
          busy.current = false;
          setPending(false);
          setError(result.error);
        } else {
          setError(operationsText("unknown"));
        }
      }
    });
  }
  return (
    <form onSubmit={submit} data-surface={surface} data-tint={tint} className="board-card" data-testid="add-board">
      <div className="flex w-full items-center justify-between">
        <fieldset disabled={pending} className="contents">
          <h2 className="flex min-w-0 flex-1 items-center font-hand text-2xl" aria-label={t("newBoard")}>
            <BoardNameInput input={nameField} value={name} onChange={setName} label={t("newBoard")} placeholder={t("namePlaceholder")} dataAutofocus />
          </h2>
        </fieldset>
        <div className="flex items-center gap-1">
          <fieldset disabled={pending} className="contents">
            <BoardStyleControl color={color} surface={surface} tint={tint} onColor={setColor} onSurface={setSurface} onTint={setTint} />
          </fieldset>
          <ImportButton panel="import-new-board" onDone={onClose} />
          <SheetCloseButton onClose={onClose} />
        </div>
      </div>
      <div className="flex justify-center">
        <span aria-hidden data-surface={surface} data-tint={tint} className="mini mini-lg" data-testid="board-preview">
          <PreviewNotes />
        </span>
      </div>
      {error && <p role="alert" className="board-chip text-sm text-danger">{error}</p>}
      {pending && !error && <p role="status" className="board-chip text-sm">{operationsText("pending")}</p>}
      <div className="board-chip flex justify-end">
        <button type="submit" disabled={pending || !name.trim()} className={primary}>{t("add")}</button>
      </div>
    </form>
  );
}

export function AddBoardDialog({ taken, initial, onClose, onSaved = () => {} }: {
  taken: Board["color"][]; initial?: BoardDraft; onClose: () => void; onSaved?: () => void;
}) {
  const t = useTranslations("boards");
  const scope = `board-create:${useId()}`;
  const active = useRef(true);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  function close() {
    active.current = false;
    onClose();
  }

  return (
    <Sheet title={t("newBoard")} bare showCloseButton={false} onClose={close}>
      <AddBoard taken={taken} initial={initial} scope={scope} active={active} onSaved={onSaved} onClose={close} onSuccess={close} />
    </Sheet>
  );
}
