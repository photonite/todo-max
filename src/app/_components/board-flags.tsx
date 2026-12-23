"use client";

import { LinkPending } from "./fetch-activity";
import { SWITCH_BOARD } from "./close-todo";
import { useSwitchTarget } from "./board-switch";
import { useTrackedRouter } from "./fetch-activity";
import Link from "next/link";
import { warmSurface } from "./surface-images";
import { usePathname } from "next/navigation";
import type { MadeBoard } from "@/lib/form-operations/card-choice-client";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { closestCenter, DndContext, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { useBackgroundSave } from "./use-background-save";
import { boardOrderScope, sendBoardOrder } from "@/lib/form-operations/board-order-client";
import { boardDeleteScope, sendBoardDelete } from "@/lib/form-operations/board-delete-client";
import { boardHref, clipName, isBoardId, isSurface, isTint, SURFACES, TINTS, type Board } from "@/lib/todos/boards";
import { COLORS, isColor } from "@/lib/todos/notes";
import { postTrackedSave } from "@/lib/form-operations/client-request";
import { boardSettingOrder, saveBoardSetting, type BoardSettingDraft } from "@/lib/form-operations/board-setting-client";
import type { RecoverySnapshot } from "@/lib/form-operations/operation-owner";
import { iconButton, primary, quiet, secondary } from "./buttons";
import { ConfirmNote } from "./confirm-note";
import { Sheet, SheetCloseButton, useSheet } from "./sheet";
import type { Suggestion } from "@/lib/sharing/suggestions";
import { BoardSharingPanel, LeaveBoard, type BoardSharingInfo } from "./board-sharing-panel";
import { BoardExport } from "./export-panel";
import { ImportButton } from "./import-panel";
import { CardChoicePicker, choiceReady, startingChoice, type ChoiceValue } from "./card-choice";
import { Avatar } from "./avatar";
import { BrushGlyph, ManageGlyph, MoreGlyph } from "./glyphs";
import { inlineField } from "./form-field-styles";
import { AddPeopleButton, PersonTag } from "./person-tag";
import { Icon } from "./icon";
import { Rich } from "./rich";
import { EmojiPicker } from "./emoji-picker";
import { Picker } from "./picker";
import { useOperationOwner, useOperations } from "./operation-provider";

/** The pickers for a board's paper color, surface pattern and surface color, on labels, shared by adding and editing. */
function StyleFields({ color, surface, tint, onColor, onSurface, onTint }: {
  color: Board["color"]; surface: Board["surface"]; tint: Board["tint"];
  onColor: (c: Board["color"]) => void; onSurface: (s: Board["surface"]) => void; onTint: (t: Board["tint"]) => void;
}) {
  const t = useTranslations("boards");
  const names = useTranslations("look");
  return (
    <div className="flex flex-col gap-1.5">
      <div role="group" aria-label={t("color")} className="flex">
        {COLORS.map((col) => (
          <button key={col} type="button" aria-label={names(`colors.${col}`)} aria-pressed={col === color} data-tooltip={names(`colors.${col}`)} onClick={() => onColor(col)} className="group grid size-9 place-items-center rounded-full">
            <span aria-hidden data-color={col} className={`block size-6 rounded-[50%_45%_55%_48%] border border-black/30 bg-[var(--note)] motion-safe:transition-transform group-hover:scale-110 ${col === color ? "ring-2 ring-[#262420] ring-offset-1" : ""}`} />
          </button>
        ))}
      </div>
      <div role="group" aria-label={t("surface")} className="grid grid-cols-7 border-t border-black/10 pt-1">
        {SURFACES.map((sf) => (
          <button key={sf} type="button" aria-label={t(`surfaces.${sf}`)} aria-pressed={sf === surface} data-tooltip={t(`surfaces.${sf}`)} data-testid={`surface-${sf}`} onClick={() => onSurface(sf)} className="group grid size-9 place-items-center rounded-md">
            <span aria-hidden data-surface={sf} data-tint="natural" className={`surface-swatch block size-7 rounded-md border border-black/30 motion-safe:transition-transform group-hover:scale-110 ${sf === surface ? "ring-2 ring-[#262420] ring-offset-1" : ""}`} />
          </button>
        ))}
      </div>
      <div role="group" aria-label={t("tint")} className="grid grid-cols-8 border-t border-black/10 pt-1">
        {TINTS.map((ti) => (
          <button key={ti} type="button" aria-label={t(`tints.${ti}`)} aria-pressed={ti === tint} data-tooltip={t(`tints.${ti}`)} data-testid={`tint-${ti}`} onClick={() => onTint(ti)} className="group grid size-8 place-items-center rounded-full">
            <span aria-hidden data-surface={surface} data-tint={ti} className={`surface-swatch block size-6 rounded-full border border-black/30 motion-safe:transition-transform group-hover:scale-110 ${ti === tint ? "ring-2 ring-[#262420] ring-offset-1" : ""}`} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** A shared popover for the look of a board, keeping each form's style state and save behavior. */
function BoardStyleControl({ color, surface, tint, onColor, onSurface, onTint }: {
  color: Board["color"]; surface: Board["surface"]; tint: Board["tint"];
  onColor: (c: Board["color"]) => void; onSurface: (s: Board["surface"]) => void; onTint: (t: Board["tint"]) => void;
}) {
  const t = useTranslations("look");
  const id = useId();
  return (
    <>
      <button type="button" aria-label={t("style")} popoverTarget={id} data-tooltip={t("style")} data-testid="board-style-toggle" className={`${iconButton} aria-expanded:bg-foreground/12 aria-expanded:ring-2 aria-expanded:ring-current/30`}>
        <BrushGlyph />
      </button>
      <Picker id={id} data-testid="board-style-panel" className="style-menu max-h-[85dvh] min-w-[19rem] overflow-y-auto rounded-xl bg-white p-2 text-[#262420] shadow-xl ring-1 ring-black/10 [color-scheme:light]">
        <div className="flex flex-col gap-1.5">
          <StyleFields color={color} surface={surface} tint={tint} onColor={onColor} onSurface={onSurface} onTint={onTint} />
        </div>
      </Picker>
    </>
  );
}

function BoardNameInput({ input, value, onChange, label, placeholder, onBlur, onKeyDown, autoFocus = false, dataAutofocus = false }: {
  input: React.RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  onBlur?: () => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  autoFocus?: boolean;
  dataAutofocus?: boolean;
}) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-1">
      <input
        ref={input}
        value={value}
        onChange={(e) => onChange(clipName(e.target.value))}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={label}
        data-testid="board-name-input"
        data-autofocus={dataAutofocus ? true : undefined}
        dir="auto"
        className={`${inlineField} min-w-0 flex-1 font-hand text-2xl`}
        autoFocus={autoFocus}
      />
      <EmojiPicker input={input} onChange={(value) => onChange(clipName(value))} />
    </span>
  );
}

/** What a board looks like in its form: a few notes with a checkbox and lines of text, but no title and no buttons. */
function PreviewNotes({ colors = [] }: { colors?: string[] }) {
  const shown = [...colors, "yellow", "pink", "blue"].slice(0, 3);
  return shown.map((c, i) => (
    <span key={i} data-color={c} className="mini-note">
      <i className="mini-box" />
      <i className="mini-line" />
      <i className="mini-line mini-short" />
    </span>
  ));
}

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

/** The icons down the side of the board's panel that switch between what it holds. The default board has nothing to share, so no sharing icon. */
function BoardRail({ tab, sharing, color, onTab }: { tab: "info" | "sharing"; sharing: boolean; color: Board["color"]; onTab: (tab: "info" | "sharing") => void }) {
  const t = useTranslations("boards");
  const list = [
    { id: "info" as const, label: t("tabInfo"), icon: <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.6v.2" /></svg> },
    ...(sharing ? [{ id: "sharing" as const, label: t("tabSharing"), icon: <PeopleIcon className="size-5" /> }] : []),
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
function PanelTitle({ name, color, nameContent, children }: { name: string; color: Board["color"]; nameContent?: React.ReactNode; children?: React.ReactNode }) {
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
function BoardEditor({ board, look, members, ownCards = 0, choices = [], canCreate = false, onClose }: { board: Board; look?: { colors: string[]; count: number; total?: number; done?: number }; members: BoardSharingInfo["members"]; ownCards?: number; choices?: { id: string; name: string }[]; canCreate?: boolean; onClose: () => void }) {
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
          <dt className="grid size-6 place-items-center text-foreground/70" aria-label={t("infoOwner")} data-tooltip={t("infoOwner")} role="img"><svg aria-hidden viewBox="0 0 24 24" className="size-5 text-amber-500" fill="currentColor" stroke="#7a5a00" strokeWidth="1.2" strokeLinejoin="round"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" /></svg></dt>
          <dd className="flex min-w-0 items-center gap-2">
            {(() => {
              const owner = members.find((m) => m.role === "owner");
              if (!owner) return <span>{t("infoYou")}</span>;
              return <><Avatar name={owner.name} url={owner.avatar} size={20} /><span dir="auto" className="min-w-0 truncate"><Rich text={owner.name || t("unknownMember")} /></span></>;
            })()}
          </dd>
          {board.isShared && (
            <>
              <dt className="grid size-6 place-items-center text-foreground/70" aria-label={t("infoPeople")} data-tooltip={t("infoPeople")} role="img"><PeopleIcon className="size-5" /></dt>
              <dd>{members.length}</dd>
            </>
          )}
          <dt className="grid size-6 place-items-center text-foreground/70" aria-label={t("infoCards")} data-tooltip={t("infoCards")} role="img"><svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 5.5A1.5 1.5 0 0 1 6.5 4h11A1.5 1.5 0 0 1 19 5.5V14l-5 6H6.5A1.5 1.5 0 0 1 5 18.5z" /><path d="M19 14h-4a1 1 0 0 0-1 1v5M8.5 9h7M8.5 12.5h4" /></svg></dt>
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

/** A small cork board with a few of the board's notes pinned on it: what the panel shows of a board on a wide screen. */
function Mini({ look, surface, tint, people }: { look?: { colors: string[]; count: number }; surface: Board["surface"]; tint: Board["tint"]; people?: BoardSharingInfo["members"] }) {
  const shown = people ? [...people].sort((a, b) => Number(b.role === "owner") - Number(a.role === "owner")).slice(0, 3) : [];
  const mini = (look?.colors ?? []).slice(0, 8);
  return (
    <span aria-hidden data-surface={surface} data-tint={tint} className="mini">
      {mini.map((color, i) => (
        <span key={i} data-color={color} className="mini-note" />
      ))}
      {look && look.count > mini.length && <span className="mini-more">+{look.count - mini.length}</span>}
      {people && (
        <>
          <span className="mini-tape" />
          <span className="mini-people">
            {shown.map((person) => (
              <span key={person.id} className="relative -ms-1 first:ms-0 rounded-full ring-1 ring-white">
                <Avatar name={person.name} url={person.avatar} size={14} />
              </span>
            ))}
          </span>
        </>
      )}
    </span>
  );
}

/** Tells the flags to come out, from the name of the board in the header. */
const SHOW = "boards:show";
/** Asks for the editor of a board to open: the detail is its id, `null` for the default board. */
const EDIT = "boards:edit";
const SHARE = "boards:share";

/** The pencil beside a board: it edits that board without opening it. */
function Pencil({ name, onClick, className = "" }: { name: string; onClick: () => void; className?: string }) {
  const t = useTranslations("boards");
  return (
    <button type="button" aria-label={t("edit", { name })} data-tooltip={t("edit", { name })} data-testid="board-edit" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onClick(); }} className={`flag-edit ${className}`}>
      <ManageGlyph className="size-4" />
    </button>
  );
}

/** The name of the open board, in the header. Hovering or touching it brings out the boards, and the pencil beside it edits it. */
export function BoardName({ id: pageId, name: pageName, color: pageColor, shared: pageShared = false, editable: pageEditable = true }: { id: string | null; name: string; color: Board["color"]; shared?: boolean; editable?: boolean }) {
  const t = useTranslations("boards");
  // While another board is being fetched, its name, color, id, shared state, and editability are already here.
  const switching = useSwitchTarget();
  const id = switching ? switching.id : pageId;
  const name = switching?.name ?? pageName;
  const color = (switching?.color as Board["color"] | undefined) ?? pageColor;
  const shared = switching?.shared ?? pageShared;
  const editable = switching?.editable ?? pageEditable;
  // On a wide screen the boards come down as a panel under the name, so they are told where it is.
  const show = (e: React.SyntheticEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    window.dispatchEvent(new CustomEvent(SHOW, { detail: { x: box.left, y: box.bottom, hover: e.type === "pointerenter" } }));
  };
  return (
    <span className="board-title-wrap min-w-0">
      <button type="button" data-color={color} data-testid="board-title" aria-label={t("show", { name: shared ? t("sharedBoardName", { name }) : name })} onPointerEnter={(e) => { if (e.pointerType === "mouse") show(e); }} onClick={(e) => { if ((e.nativeEvent as PointerEvent).pointerType === "mouse" || (e.target as Element).closest("[data-edit]")) window.dispatchEvent(new CustomEvent(EDIT, { detail: id })); else show(e); }} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) show(e); }} className="board-title">
        {/* The underline is under the name alone: the icon after it is clear of it. */}
        <span aria-hidden className="board-title-tape" style={editable ? { insetInlineEnd: "1.875rem" } : undefined} />
        <span dir="auto" className="min-w-0 truncate max-sm:whitespace-normal max-sm:break-words max-sm:[display:-webkit-box] max-sm:[-webkit-box-orient:vertical] max-sm:[-webkit-line-clamp:2] max-sm:!my-0 max-sm:!py-0"><Rich text={name} /></span>
        {editable && <span data-edit data-testid="board-title-edit" aria-hidden className="board-title-edit ms-1.5 grid size-6 shrink-0 place-items-center"><ManageGlyph className="size-6" /></span>}
      </button>
    </span>
  );
}

function PeopleIcon({ className }: { className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="8" r="3" /><path d="M3.5 19c.6-3.5 2.4-5 5.5-5s4.9 1.5 5.5 5M16 5.2a3 3 0 0 1 0 5.6M17 14.2c2.1.4 3.2 1.9 3.5 4.8" />
    </svg>
  );
}


/** The people of a shared board: name tags hanging from a strip of washi tape above the notes. The owner's is larger and has a crown. */
export function BoardPeople({ boardId, people, className = "", inert = false }: { boardId: string; people: { id: string; name: string; avatar: string | null; owner: boolean; admin?: boolean; you?: boolean }[]; className?: string; inert?: boolean }) {
  const t = useTranslations("boards");
  const sharing = useTranslations("sharing");
  const share = () => window.dispatchEvent(new CustomEvent(SHARE, { detail: boardId }));
  const owner = people.find((person) => person.owner);
  const ordered = [...(owner ? [owner] : []), ...people.filter((person) => !person.owner)];
  return (
    <aside aria-label={sharing("sharedWith", { names: people.map((person) => person.name).join(", ") })} data-testid="board-people" inert={inert} className={`board-people relative flex items-start justify-end gap-2 px-3 pb-1 pt-2 ${className}`}>
      <ul className="relative flex min-w-0 flex-wrap items-start justify-end gap-x-3 gap-y-3 pb-1.5">
        {ordered.map((person, i) => {
          const who = person.you ? t("you") : person.name;
          const label = person.owner ? `${who} (${t("ownerRole")})` : person.admin ? `${who} (${t("adminRole")})` : who;
          return (
            <li key={person.id}>
              <PersonTag name={person.name} avatar={person.avatar} owner={person.owner} admin={person.admin} you={person.you} label={label} index={i} testId={person.owner ? "board-owner" : "board-person"} onClick={share} />
            </li>
          );
        })}
        <li>
          <AddPeopleButton testId="board-add-people" label={t("sharing")} onClick={share} index={ordered.length} />
        </li>
      </ul>
    </aside>
  );
}

/** A board's tile in the panel: pressing it opens the board, the pencil edits it, and dragging it puts it in order. */
function Tile({ board, look, members, open, sortable, peek, touch, onOpen, onEdit }: {
  board: Board; look?: { colors: string[]; count: number }; members: BoardSharingInfo["members"]; open: boolean; sortable: boolean; peek: boolean;
  touch: Record<string, unknown>; onOpen: (e: React.MouseEvent<HTMLAnchorElement>) => void; onEdit: () => void;
}) {
  const key = board.id ?? "default";
  const t = useTranslations("boards");
  // Only the board's images are fetched ahead of pressing it. The page is not: that would be a second request for every switch.
  const warm = () => { if (!open) warmSurface(board.surface); };
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: key, disabled: !sortable });
  const style = { transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined, transition, zIndex: isDragging ? 5 : undefined };
  return (
    <div ref={setNodeRef} style={style} data-color={board.color} data-dragging={isDragging || undefined} className="flag-item">
      <Link
        href={boardHref(board.id)}
        prefetch={false}
        scroll={false}
        onPointerEnter={warm}
        onFocus={warm}
        onClick={onOpen}
        aria-current={open ? "page" : undefined}
        aria-label={board.isShared ? t("sharedBoardName", { name: board.name }) : open ? undefined : board.name}
        data-tooltip={board.isShared ? t("sharedBoardName", { name: board.name }) : board.name}
        data-open={open ? "true" : undefined}
        data-peek={peek ? "true" : undefined}
        data-color={board.color}
        data-testid="board-flag"
        data-board={key}
        className="flag"
        {...touch}
        {...(sortable ? { "aria-describedby": attributes["aria-describedby"], "aria-roledescription": attributes["aria-roledescription"], ...listeners } : {})}
      >
        <LinkPending />
        <Mini look={look} surface={board.surface} tint={board.tint} people={board.isShared ? members : undefined} />
        <span dir="auto" className="flag-name"><Rich text={board.name} /></span>
      </Link>
      {/* One button, whatever the person can do: it opens the board's panel, to look at it, edit it or share it. */}
      {!board.unsorted && <Pencil name={board.name} onClick={onEdit} />}
    </div>
  );
}

/**
 * The person's boards: on a wide screen a panel of colored paper strips under the name in the header, on a phone flags
 * along the bottom. With only the default board they are that board and a tile for adding another.
 */
export function BoardFlags({ boards, looks = {}, sharing = {}, userId, userEmail = "", suggestions = [] }: { boards: Board[]; looks?: Record<string, { colors: string[]; count: number; total?: number; done?: number }>; sharing?: Record<string, BoardSharingInfo>; userId: string; userEmail?: string; suggestions?: Suggestion[] }) {
  const t = useTranslations("boards");
  const operationsText = useTranslations("formOperations");
  const leaveText = useTranslations("leave");
  const locale = useLocale();
  const owner = useOperationOwner();
  const router = useTrackedRouter();
  const save = useBackgroundSave();
  const switching = useSwitchTarget();
  useLayoutEffect(() => { owner.initializeAccount(userId); }, [owner, userId]);
  // The open board is in the address. Under an open todo the address says nothing about it, so the last one stays.
  const path = usePathname();
  const target = /^\/b\/(unsorted|[0-9a-f-]{36})/i.exec(path)?.[1] ?? (path === "/" ? null : undefined);
  const [current, setCurrent] = useState<string | null>(target ?? null);
  if (target !== undefined && target !== current) setCurrent(target);
  // Where the name in the header is: on a wide screen the boards come down from there.
  const [anchor, setAnchor] = useState<{ x: number; y: number }>();
  const [peek, setPeek] = useState<string | null>(null);
  // The strip is out of sight until the pointer comes near its edge, a finger taps the hint, or the keyboard reaches it.
  const [shown, setShown] = useState(false);
  const away = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The touch that brings the strip out must not also press what comes out under the finger.
  const opened = useRef(0);
  const phone = () => window.matchMedia("(max-width: 639px)").matches;
  const show = () => {
    clearTimeout(away.current);
    setShown(true);
  };
  const hide = (after: number) => {
    clearTimeout(away.current);
    away.current = setTimeout(() => setShown(false), after);
  };
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const peekTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The board being edited: its id, `null` for the default one, `undefined` when none is.
  const [managing, setManaging] = useState<{ id: string | null; tab: "info" | "sharing"; generation: number }>();
  const [manageExit, setManageExit] = useState<"close" | "sharing" | "info">();
  const sharingGeneration = useRef(0);
  const sharingDirty = useRef(false);
  useLayoutEffect(() => () => { sharingGeneration.current++; }, []);
  useLayoutEffect(() => owner.subscribe(() => {
    if (owner.getAccountId() !== userId) {
      sharingGeneration.current++;
      setManaging((current) => current?.tab === "sharing" ? undefined : current);
    }
  }), [owner, userId]);
  const edit = (id: string | null) => { clearTimeout(away.current); setShown(false); sharingDirty.current = false; setManaging({ id, tab: "info", generation: ++sharingGeneration.current }); };
  const dndId = useId();
  const dropped = useRef(0);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 350, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates, keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] } }),
  );
  // The default board stays first: only the others are put in order.
  const own = boards.filter((b) => b.id !== null && !b.guest && !b.unsorted).map((b) => b.id!);
  function onDragEnd(e: DragEndEvent) {
    // What is let go of is not also pressed.
    dropped.current = Date.now();
    const from = own.indexOf(String(e.active.id));
    const to = e.over ? own.indexOf(String(e.over.id)) : -1;
    if (from < 0 || to < 0 || from === to) return;
    const next = arrayMove(own, from, to);
    const errors = { authentication: operationsText("authenticationError"), rejected: operationsText("saveError") };
    save({
      scope: boardOrderScope,
      label: t("arranging"),
      authenticationError: errors.authentication,
      order: boardOrderScope,
      repeatable: true,
      send: (token) => sendBoardOrder(next, token, locale, errors),
    });
  }

  // A new board is named on a note in the middle of the screen, like a new todo.
  const [adding, setAdding] = useSheet();

  // The name in the header asks for the flags. The pointer has some way to go to reach them, so they wait a little longer.
  useEffect(() => {
    const onShow = (e: Event) => {
      const at = (e as CustomEvent<{ x: number; y: number; hover: boolean }>).detail;
      // Whatever brought the boards out, the tap that did it must not also land on one of them, or on a note beneath.
      if (!at?.hover) opened.current = Date.now();
      if (at) setAnchor({ x: Math.max(8, Math.min(at.x, window.innerWidth - 17 * 16 - 8)), y: at.y });
      show();
      // A pointer has some way to go to reach them, so they wait a little; a finger has no pointer to leave, so they stay until it is done with them.
      if (at?.hover || !phone()) hide(1800);
    };
    window.addEventListener(SHOW, onShow);
    return () => window.removeEventListener(SHOW, onShow);
  });

  // The pencil beside the name in the header edits the open board.
  useEffect(() => {
    const onEdit = (e: Event) => edit((e as CustomEvent<string | null>).detail ?? null);
    const onShare = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (boards.some((b) => b.id === id)) {
        clearTimeout(away.current);
        setShown(false);
        sharingDirty.current = false;
        setManaging({ id, tab: "sharing", generation: ++sharingGeneration.current });
      }
    };
    window.addEventListener(EDIT, onEdit);
    window.addEventListener(SHARE, onShare);
    return () => { window.removeEventListener(EDIT, onEdit); window.removeEventListener(SHARE, onShare); };
  }, [boards]);

  // The number keys open the first nine boards, unless something else has the keyboard.
  useEffect(() => {
    if (boards.length < 2) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !/^[1-9]$/.test(e.key)) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")) return;
      if (document.querySelector("dialog[open], :popover-open:not([data-tooltip-layer]), main[inert]")) return;
      const board = boards[Number(e.key) - 1];
      const shownId = switching ? switching.id : current;
      if (!board || board.id === shownId) return;
      e.preventDefault();
      warmSurface(board.surface);
      const href = boardHref(board.id);
      const look = looks[board.id ?? "default"];
      const people = board.isShared && board.id ? (sharing[board.id]?.members ?? []).map((m) => ({ id: m.id, name: m.name, avatar: m.avatar, owner: m.role === "owner", admin: m.role === "admin", you: m.id === userId })) : undefined;
      window.dispatchEvent(new CustomEvent(SWITCH_BOARD, { detail: { id: board.id, href, name: board.name, color: board.color, surface: board.surface, tint: board.tint, shared: !!board.isShared, editable: !board.unsorted && (!board.guest || !!board.canManage), colors: look?.colors, count: look?.count, people } }));
      router.push(href, { scroll: false });
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [boards, current, looks, router, sharing, switching, userId]);

  // On a phone they stay out until one is chosen, a touch lands outside them or Escape is pressed, and the page behind does not move.
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!shown || !phone()) return;
    const close = () => { clearTimeout(away.current); setShown(false); };
    const outside = (e: PointerEvent) => {
      if (e.target instanceof Element && (panel.current?.contains(e.target) || e.target.closest('[data-testid="board-title"]'))) return;
      close();
    };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.documentElement.setAttribute("data-boards-open", "");
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.documentElement.removeAttribute("data-boards-open");
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [shown]);

  return (
    <>
      {/* On a phone the page behind the boards is dimmed, and touching it puts them away. */}
      <div aria-hidden data-shown={shown} className="board-flags-veil" />
      <nav
        ref={panel}
        aria-label={t("label")}
        data-testid="board-flags"
        data-shown={shown}
        className="board-flags"
        style={anchor ? ({ "--panel-x": `${anchor.x}px`, "--panel-y": `${anchor.y}px` } as React.CSSProperties) : undefined}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") show(); }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") hide(350); }}
        onClickCapture={(e) => { if (!shown || Date.now() - opened.current < 600 || Date.now() - dropped.current < 400) { e.preventDefault(); e.stopPropagation(); } }}
        onFocus={show}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) hide(150); }}
      >
        <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={own} strategy={rectSortingStrategy}>
            {boards.map((b) => {
              const key = b.id ?? "default";
              // On a touch screen holding a flag shows its name for a moment.
              const touch = {
                onPointerDown: (e: React.PointerEvent) => {
                  if (e.pointerType !== "touch") return;
                  hold.current = setTimeout(() => {
                    setPeek(key);
                    clearTimeout(peekTimer.current);
                    peekTimer.current = setTimeout(() => setPeek(null), 1800);
                  }, 450);
                },
                onPointerUp: () => clearTimeout(hold.current),
                onPointerCancel: () => clearTimeout(hold.current),
                onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
              };
              return (
                <Tile
                  key={key}
                  board={b}
                  look={looks[key]}
                  members={(b.id && sharing[b.id]?.members) || []}
                  open={(switching ? switching.id : current) === b.id}
                  sortable={b.id !== null && !b.guest && !b.unsorted && own.length > 1}
                  peek={peek === key}
                  touch={touch}
                  onOpen={(e) => {
                    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    clearTimeout(away.current);
                    setShown(false);
                    const shownId = switching ? switching.id : current;
                    if (b.id !== shownId) {
                      warmSurface(b.surface);
                      const look = looks[key];
                      const people = b.isShared && b.id ? (sharing[b.id]?.members ?? []).map((m) => ({ id: m.id, name: m.name, avatar: m.avatar, owner: m.role === "owner", admin: m.role === "admin", you: m.id === userId })) : undefined;
                      window.dispatchEvent(new CustomEvent(SWITCH_BOARD, { detail: { id: b.id, href: boardHref(b.id), name: b.name, color: b.color, surface: b.surface, tint: b.tint, shared: !!b.isShared, editable: !b.unsorted && (!b.guest || !!b.canManage), colors: look?.colors, count: look?.count, people } }));
                    }
                  }}
                  onEdit={() => edit(b.id)}
                />
              );
            })}
          </SortableContext>
        </DndContext>
        <button type="button" onClick={() => { clearTimeout(away.current); setShown(false); setAdding(true); }} aria-label={t("newBoard")} data-tooltip={t("newBoard")} data-testid="board-add" className="flag flag-add" disabled={own.length >= 11}>
          <span aria-hidden>+</span>
        </button>
      </nav>
      {managing && (() => {
        const target = boards.find((b) => b.id === managing.id);
        // A board that has gone (left or deleted) is no longer edited, rather than showing the default board in its place.
        if (!target) return null;
        const tab = managing.tab === "sharing" && target.id ? "sharing" : "info";
        const leave = (next: "close" | "sharing" | "info") => {
          setManageExit(undefined);
          sharingDirty.current = false;
          if (tab === "sharing") sharingGeneration.current++;
          router.refresh();
          if (next === "close") setManaging(undefined);
          else {
            setManaging({ id: managing.id, tab: next, generation: ++sharingGeneration.current });
          }
        };
        const requestLeave = (next: "close" | "sharing" | "info") => {
          if (next === tab) return;
          if (tab === "sharing" && sharingDirty.current) setManageExit(next);
          else leave(next);
        };
        const rail = <BoardRail tab={tab} sharing={!!target.id} color={target.color} onTab={requestLeave} />;
        const close = () => requestLeave("close");
        return (
          <>
          <Sheet title={t("manageTitle")} bare wide showCloseButton={false} onClose={close}>
            <div className="flex flex-col items-stretch sm:flex-row sm:items-start">
              {rail}
            {tab === "info" ? (
              <BoardEditor key={managing.id ?? "default"} board={target} look={looks[managing.id ?? "default"]} members={(managing.id && sharing[managing.id]?.members) || []} ownCards={(managing.id && sharing[managing.id]?.ownCards) || 0} choices={(managing.id && sharing[managing.id]?.boards) || []} canCreate={!!(managing.id && sharing[managing.id]?.canCreateBoard)} onClose={close} />
            ) : (
              <div data-surface={target.surface} data-tint={target.tint} className="board-card min-w-0 flex-1" id="board-tabpanel" role="tabpanel" aria-labelledby="board-tab-sharing">
                <PanelTitle name={target.name} color={target.color}><SheetCloseButton onClose={close} /></PanelTitle>
                <BoardSharingPanel boardId={target.id!} active={() => sharingGeneration.current === managing.generation} onDirtyChange={(dirty) => { sharingDirty.current = dirty; }} shared={!!target.isShared} owner={!target.guest} canManage={!target.guest || !!target.canManage} userId={userId} userEmail={userEmail} suggestions={suggestions} shareOrder={!!target.shareOrder} shareStyling={!!target.shareStyling} onDone={close} info={sharing[target.id!] ?? { members: [], invites: [], linkOn: false }} />
              </div>
            )}
            </div>
          </Sheet>
          {manageExit && (
            <ConfirmNote
              title={leaveText("title")}
              body={leaveText("body")}
              confirmLabel={leaveText("discard")}
              stayLabel={leaveText("keep")}
              danger
              onConfirm={() => leave(manageExit)}
              onStay={() => setManageExit(undefined)}
            />
          )}
          </>
        );
      })()}
      {adding && <AddBoardDialog taken={boards.map((b) => b.color)} onClose={() => setAdding(false)} />}
    </>
  );
}
