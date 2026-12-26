"use client";

import { useTrackedRouter } from "@/app/_components/saving/fetch-activity";
import type { MadeBoard } from "../../../lib/form-operations/card-choice-client";
import { useLayoutEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useBackgroundSave } from "@/app/_components/saving/use-background-save";
import { boardDeleteScope, sendBoardDelete } from "../../../lib/form-operations/board-delete-client";
import { type Board } from "../../../lib/todos/boards";
import { boardSettingOrder, saveBoardSetting, type BoardSettingDraft } from "../../../lib/form-operations/board-setting-client";
import { iconButton, primary, quiet, secondary } from "@/app/_components/ui/buttons";
import { SheetCloseButton } from "@/app/_components/ui/sheet";
import { LeaveBoard, type BoardSharingInfo } from "@/app/_components/sharing/board-sharing-panel";
import { BoardExport } from "@/app/_components/transfer/export-panel";
import { ImportButton } from "@/app/_components/transfer/import-panel";
import { Picker } from "@/app/_components/ui/picker";
import { CardChoicePicker, choiceReady, startingChoice, type ChoiceValue } from "./card-choice";
import { Avatar } from "@/app/_components/ui/avatar";
import { CrownGlyph, InfoGlyph, MoreGlyph, NoteGlyph, PeopleGlyph } from "@/app/_components/ui/glyphs";
import { Icon } from "@/app/_components/ui/icon";
import { Rich } from "@/app/_components/ui/rich";
import { useOperationOwner, useOperations } from "@/app/_components/saving/operation-provider";
import { BoardNameInput, BoardStyleControl, PreviewNotes } from "./board-style-fields";

/** The icons down the side of the board's panel that switch between what it holds. The default board has nothing to share, so no sharing icon. */
export function BoardRail({ tab, sharing, color, onTab }: { tab: "info" | "sharing"; sharing: boolean; color: Board["color"]; onTab: (tab: "info" | "sharing") => void }) {
  const t = useTranslations("boards");
  const list = [
    { id: "info" as const, label: t("tabInfo"), icon: <InfoGlyph /> },
    ...(sharing ? [{ id: "sharing" as const, label: t("tabSharing"), icon: <PeopleGlyph /> }] : []),
  ];
  if (list.length < 2) return null;
  return (
    <div role="tablist" aria-orientation="vertical" aria-label={t("manageTitle")} className="board-rail relative z-10 -mb-3 flex shrink-0 flex-row items-end gap-2 ps-4 sm:-me-3 sm:mb-0 sm:flex-col sm:items-end sm:ps-0 sm:pt-10">
      {list.map(({ id, label, icon }) => (
        <button key={id} type="button" role="tab" id={`board-tab-${id}`} aria-selected={tab === id} aria-controls="board-tabpanel" aria-label={label} data-tooltip={label} data-testid={`board-tab-${id}`} onClick={() => onTab(id)}
          data-color={color}
          className={`grid w-12 place-items-center rounded-t-xl border-x border-t border-black/15 bg-[var(--note,#fffdf5)] pb-3 text-foreground shadow-[0_-2px_5px_rgb(0_0_0/0.22)] motion-safe:transition-[width,height,opacity] focus-visible:outline-2 sm:h-12 sm:rounded-s-xl sm:rounded-te-none sm:border-x-0 sm:border-y sm:border-s sm:pb-0 sm:pe-3 sm:shadow-[-3px_2px_5px_rgb(0_0_0/0.28)] ${tab === id ? "h-12 sm:w-14" : "h-10 brightness-[0.93] hover:brightness-100 sm:w-11 sm:hover:w-12"}`}>
          {icon}
        </button>
      ))}
    </div>
  );
}

/** The heading of the board's panel: its name, underlined in the board's color as in the header. `children` sit at its end. */
export function PanelTitle({ name, color, nameContent, children }: { name: string; color: Board["color"]; nameContent?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-2 self-stretch">
      <h2 className="flex min-w-0 flex-1 items-center gap-2 font-hand text-2xl" data-testid="board-panel-title" aria-label={name}>
        {nameContent ?? (
          <span data-color={color} className="board-title pointer-events-none">
            <span className="board-title-tape" />
            <span dir="auto" className="min-w-0 truncate"><Rich text={name} /></span>
          </span>
        )}
      </h2>
      {children}
    </div>
  );
}

/** Name, color, surface and deletion of a board, on a note with a preview of the board that changes as it is edited. */
export function BoardEditor({ board, look, members, ownCards = 0, choices = [], canCreate = false, onClose }: { board: Board; look?: { colors: string[]; count: number; total?: number; done?: number }; members: BoardSharingInfo["members"]; ownCards?: number; choices?: { id: string; name: string }[]; canCreate?: boolean; onClose: () => void }) {
  const t = useTranslations("boards");
  const operationsText = useTranslations("formOperations");
  const locale = useLocale();
  const owner = useOperationOwner();
  const operations = useOperations();
  const router = useTrackedRouter();
  const scope = `board-editor:${board.id ?? "default"}`;
  const active = useRef(true);
  const submitted = useRef<number | null>(null);
  const account = useRef(owner.getAccountId());
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  useLayoutEffect(() => owner.subscribe(() => {
    if (submitted.current !== null && owner.getAccountId() !== account.current) onClose();
  }), [owner, onClose]);
  const [name, setName] = useState(board.name);
  const lastName = useRef(board.name);
  const nameField = useRef<HTMLInputElement>(null);
  const [color, setColor] = useState(board.color);
  const [surface, setSurface] = useState(board.surface);
  const [tint, setTint] = useState(board.tint);
  const [error, setError] = useState<string>();
  const [sure, setSure] = useState(false);
  const [leaving, setLeaving] = useState(false);
  // For a shared board: what to do with the person's own cards, which are left with no board unless they say otherwise.
  const [value, setValue] = useState<ChoiceValue>(() => startingChoice("unsorted", choices, canCreate));
  const made = useRef<MadeBoard>({ current: null });
  const [armed, setArmed] = useState(false);
  const cardChoice = useTranslations("cardChoice");
  const save = useBackgroundSave();
  const [editing, setEditing] = useState(false);
  const canEdit = !board.guest || !!board.canManage;
  /** The menu of more actions, and the button that opens it, which the panels opened from it open by. */
  const opened = { menu: `more-board-${board.id ?? "default"}`, anchor: `--more-board-${board.id ?? "default"}` };
  const deleteScope = board.id ? boardDeleteScope(board.id) : null;
  const deleting = deleteScope !== null && operations.some((operation) => operation.scope === deleteScope && operation.status === "pending");
  const saving = operations.some((operation) => operation.scope === scope && operation.status === "pending");
  function saveSetting(setting: BoardSettingDraft["setting"], value: string) {
    if (!owner.getAccountId()) {
      if (setting === "name") lastName.current = board.name;
      setError(operationsText("authenticationError"));
      return;
    }
    const snapshot: BoardSettingDraft = {
      kind: "board-setting", board: board.id ?? "", shared: board.isShared && board.id ? "true" : "false", setting, value,
    };
    const operation = owner.start({
      scope,
      label: `${board.name} · ${t(setting === "name" ? "rename" : setting)}`,
      snapshot,
      authenticationError: operationsText("authenticationError"),
      order: boardSettingOrder(snapshot),
      repeatable: true,
      send: (token) => saveBoardSetting(snapshot, token, locale, {
        authentication: operationsText("authenticationError"), rejected: t("error"),
      }),
    });
    account.current = owner.getAccountId();
    submitted.current = operation.id;
    void operation.settled.then((result) => {
      if (result.status === "succeeded" && !active.current) router.refresh();
      else if (active.current && result.status === "failed") {
        if (setting === "name" && lastName.current === value) lastName.current = board.name;
        setError(result.error);
      } else if (active.current && result.status === "unknown") {
        setError(operationsText("unknown"));
      }
    });
  }
  function removeBoard() {
    if (!board.id || !deleteScope) return;
    const id = board.id;
    const errors = { authentication: operationsText("authenticationError"), rejected: t("error") };
    setError(undefined);
    const startedAt = window.location.pathname;
    save({
      scope: deleteScope,
      label: `${board.name} · ${t("delete")}`,
      authenticationError: errors.authentication,
      send: (token) => sendBoardDelete(id, !!board.isShared, board.isShared && ownCards > 0 ? value : null, token, locale, errors, made.current),
      after: (result) => {
        if (result.status === "succeeded") {
          // The board may already have left the list, which closes this; the move still happens unless the person went elsewhere.
          if (active.current) onClose();
          if (window.location.pathname === startedAt) router.push(result.value);
        } else if (active.current && result.status === "failed") {
          setError(result.error);
        } else if (active.current && result.status === "unknown") {
          setError(operationsText("unknown"));
        }
      },
    });
  }
  const saveName = () => {
    const value = name.trim() || board.name;
    if (!name.trim()) setName(value);
    if (value === lastName.current) return;
    lastName.current = value;
    setError(undefined);
    saveSetting("name", value);
  };
  return (
    <div data-surface={surface} data-tint={tint} className="board-card min-w-0 flex-1" data-testid="manage-board" id="board-tabpanel">
      <PanelTitle
        name={name}
        color={color}
        nameContent={editing && canEdit ? (
          <BoardNameInput
            input={nameField}
            value={name}
            onChange={setName}
            label={t("rename")}
            onBlur={saveName}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
            autoFocus
          />
        ) : undefined}
      >
        {canEdit && !editing && <button type="button" data-testid="board-edit-info" aria-label={t("edit", { name: board.name })} data-tooltip={t("edit", { name: board.name })} onClick={() => setEditing(true)} className={iconButton}><Icon e="✏️" /></button>}
        {canEdit && <BoardStyleControl color={color} surface={surface} tint={tint}
          onColor={(c) => { setColor(c); setError(undefined); saveSetting("color", c); }}
          onSurface={(x) => { setSurface(x); setError(undefined); saveSetting("surface", x); }}
          onTint={(x) => { setTint(x); setError(undefined); saveSetting("tint", x); }} />}
        {/* Exporting is not editing the board: it is kept apart from the tools that do. Anyone who can open the board can export it. */}
        {canEdit && !board.unsorted && <span aria-hidden className="mx-1 h-5 w-px bg-current/25" />}
        {/* Moving cards in and out is not editing the board, and not often done: it waits in a menu. */}
        <button type="button" popoverTarget={`more-board-${board.id ?? "default"}`} style={{ anchorName: `--more-board-${board.id ?? "default"}` } as React.CSSProperties} className={iconButton} aria-label={t("moreActions")} data-tooltip={t("moreActions")} data-testid="board-more"><MoreGlyph /></button>
        <Picker id={`more-board-${board.id ?? "default"}`} className="style-menu near-button note paper min-w-[16rem] p-2" data-testid="board-more-menu">
          <BoardExport board={board.id} unsorted={board.unsorted} panel={`export-board-${board.id ?? "default"}`} row from={opened} />
          <ImportButton panel={`import-board-${board.id ?? "default"}`} row from={opened} into={board.unsorted ? "unsorted" : board.id === null ? "focus" : { board: board.id, shared: !!board.isShared }} onDone={onClose} />
        </Picker>
        <SheetCloseButton onClose={onClose} />
      </PanelTitle>
      <div className="flex justify-center">
        <span aria-hidden data-surface={surface} data-tint={tint} className="mini mini-lg" data-testid="board-preview">
          <PreviewNotes colors={look?.colors} />
        </span>
      </div>
      {!editing && (
        <dl className="board-chip grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 text-base" data-testid="board-info">
          <dt className="grid size-6 place-items-center text-foreground/70" aria-label={t("infoOwner")} data-tooltip={t("infoOwner")} role="img"><CrownGlyph /></dt>
          <dd className="flex min-w-0 items-center gap-2">
            {(() => {
              const owner = members.find((m) => m.role === "owner");
              if (!owner) return <span>{t("infoYou")}</span>;
              return <><Avatar name={owner.name} url={owner.avatar} size={20} /><span dir="auto" className="min-w-0 truncate"><Rich text={owner.name || t("unknownMember")} /></span></>;
            })()}
          </dd>
          {board.isShared && (
            <>
              <dt className="grid size-6 place-items-center text-foreground/70" aria-label={t("infoPeople")} data-tooltip={t("infoPeople")} role="img"><PeopleGlyph /></dt>
              <dd>{members.length}</dd>
            </>
          )}
          <dt className="grid size-6 place-items-center text-foreground/70" aria-label={t("infoCards")} data-tooltip={t("infoCards")} role="img"><NoteGlyph /></dt>
          <dd>{look?.total ?? 0}{look?.done ? <span className="text-foreground/60"> · {t("infoDone", { n: look.done })}</span> : null}</dd>
        </dl>
      )}
      {error && <p role="alert" className="board-chip text-sm text-danger">{error}</p>}
      <div className="board-chip flex items-center justify-between gap-2">
        {board.id !== null && canEdit && editing ? (
          sure ? (
            <div className="board-chip flex flex-col gap-1 text-sm">
              {board.isShared ? (
                // A shared board's cards are other people's too, so only the person's own are asked about; the rest are left with their owners.
                ownCards > 0 && <CardChoicePicker value={value} onChange={(next) => { setArmed(false); setValue(next); }} count={ownCards} boards={choices} canCreate={canCreate} options={["unsorted", "focus", "board", "delete"]} />
              ) : <p>{t("deleteHint")}</p>}
              <div className="flex gap-1">
                <button type="button" className={quiet} onClick={() => { setArmed(false); setSure(false); }}>{t("keep")}</button>
                <button type="button" disabled={deleting || (board.isShared && ownCards > 0 && !choiceReady(value))} data-testid="confirm-delete-board" className={`${secondary} text-danger`} onClick={() => { if (board.isShared && ownCards > 0 && value.choice === "delete" && !armed) setArmed(true); else removeBoard(); }}>{board.isShared && ownCards > 0 && value.choice === "delete" && armed ? cardChoice("deleteConfirm") : t("confirmDelete")}</button>
              </div>
            </div>
          ) : (
            <button type="button" data-testid="delete-board" className={`${secondary} text-danger`} onClick={() => setSure(true)}>{t("delete")}</button>
          )
        ) : board.id !== null && board.guest ? <LeaveBoard boardId={board.id} onLeft={onClose} onConfirming={setLeaving} ownCards={ownCards} boards={choices} canCreate={canCreate} /> : <span />}
        <div className="flex items-center gap-2">
          {saving && <span role="status" className="text-sm">{operationsText("pending")}</span>}
          {!sure && !leaving && <button type="button" data-testid="board-done" onClick={editing ? () => setEditing(false) : onClose} className={primary}>{t("done")}</button>}
        </div>
      </div>
    </div>
  );
}
