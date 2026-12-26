"use client";

import { useTrackedRouter, useTrackedTransition } from "@/app/_components/saving/fetch-activity";
import { useEffect, useRef, useState } from "react";

import { useLocale, useTranslations } from "next-intl";
import { postTrackedSave } from "../../../lib/form-operations/client-request";
import { primary, secondary, smallIconButton } from "@/app/_components/ui/buttons";
import { CheckGlyph, CloseGlyph, CopyGlyph, CrownGlyph, LeaveGlyph, LinkGlyph, LinkOffGlyph, MailGlyph, PeopleGlyph, RefreshGlyph, SendGlyph, ShieldGlyph, ShieldOffGlyph, UserMinusGlyph } from "@/app/_components/ui/glyphs";
import { Avatar } from "@/app/_components/ui/avatar";
import { Checkbox } from "@/app/_components/ui/checkbox";
import { EmailCombobox } from "./email-combobox";
import type { Suggestion } from "../../../lib/sharing/suggestions";
import { Icon } from "@/app/_components/ui/icon";
import { Rich } from "@/app/_components/ui/rich";
import { useBoardInvitation } from "./use-board-invitation";
import { useBoardLink } from "./use-board-link";
import { useBoardSharingChoice } from "./use-board-sharing-choice";
import { useBoardSharingAction } from "./use-board-sharing-action";
import { useOperationOwner, useOperations } from "@/app/_components/saving/operation-provider";
import { CardChoicePicker, choiceReady, startingChoice, type ChoiceValue } from "@/app/_components/board/card-choice";
import { boardForCards, type MadeBoard } from "../../../lib/form-operations/card-choice-client";

export type BoardSharingInfo = {
  members: { id: string; name: string; avatar: string | null; role: "owner" | "admin" | "member" }[];
  invites: { id: string; email: string }[];
  linkOn: boolean;
  /** How many cards of the viewer's own are on the board, and the boards of theirs they could take them to. */
  ownCards?: number;
  boards?: { id: string; name: string }[];
  /** Whether they can still make a board, to take the cards to. */
  canCreateBoard?: boolean;
};

/** A control that is only an icon: its meaning is in the label and tooltip. */
export function Tool({ label, onClick, disabled, type = "button", children }: { label: string; onClick?: () => void; disabled?: boolean; type?: "button" | "submit"; children: React.ReactNode }) {
  return <button type={type} aria-label={label} data-tooltip={label} disabled={disabled} onClick={onClick} className={smallIconButton}>{children}</button>;
}

/** What a note is about: its icon on a line of its own above the rows, centered over their avatars. */
function SectionHead({ label, children }: { label: string; children: React.ReactNode }) {
  return <div role="img" aria-label={label} data-tooltip={label} className="mb-1.5 flex border-b border-current/15 pb-1"><span className="flex w-[26px] justify-center">{children}</span></div>;
}

/** Leaving a shared board, asked once before it happens: shown on both tabs of the board panel for a person who is not its owner. */
export function LeaveBoard({ boardId, onLeft, onConfirming, active = () => true, ownCards = 0, boards = [], canCreate = false }: { boardId: string; onLeft?: () => void; onConfirming?: (confirming: boolean) => void; active?: () => boolean; ownCards?: number; boards?: { id: string; name: string }[]; canCreate?: boolean }) {
  const t = useTranslations("boards");
  const c = useTranslations("common");
  const operationsText = useTranslations("formOperations");
  const locale = useLocale();
  const router = useTrackedRouter();
  const owner = useOperationOwner();
  const operations = useOperations();
  const mounted = useRef(true);
  const busy = useRef(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string>();
  // What to do with the leaver's own cards: they stay unless the person says otherwise, and deleting takes a second press.
  const [value, setValue] = useState<ChoiceValue>(() => startingChoice("keep", boards, canCreate));
  const [armed, setArmed] = useState(false);
  const made = useRef<MadeBoard>({ current: null });
  const choice = useTranslations("cardChoice");
  const scope = `board-sharing:${boardId}:leave`;
  const pending = operations.some((operation) => operation.scope === scope
    && (operation.status === "pending" || operation.status === "unknown"));
  useEffect(() => () => { mounted.current = false; }, []);
  // The parent hides its Done button while this asks, so there is one way out.
  useEffect(() => { onConfirming?.(confirm); }, [confirm, onConfirming]);

  function leave() {
    if (busy.current || pending) return;
    busy.current = true;
    setError(undefined);
    const startedAt = window.location.pathname;
    const operation = owner.start({
      scope,
      label: t("leaveBoard"),
      authenticationError: operationsText("authenticationError"),
      send: async (token) => {
        const errors = { authentication: operationsText("authenticationError"), rejected: t("error") };
        const target = await boardForCards(ownCards > 0 ? value : { ...value, choice: "keep" }, token, locale, errors, made.current);
        if (target.status !== "succeeded") return target;
        const body = new FormData();
        if (ownCards > 0) body.set("choice", value.choice);
        if (target.value) body.set("board", target.value);
        const response = await postTrackedSave(`/api/form-saves/boards/${boardId}/leave`, token, locale, body);
        if (response.status === 401) return { status: "failed", error: operationsText("authenticationError") };
        if (response.status >= 400 && response.status < 500) return { status: "failed", error: t("error") };
        if (!response.ok) return { status: "unknown" };
        const result: unknown = await response.json();
        if (!result || typeof result !== "object" || Array.isArray(result)) return { status: "unknown" };
        return { status: "succeeded", value: "destination" in result && typeof result.destination === "string" ? result.destination : "/" };
      },
    });
    void operation.settled.then((outcome) => {
      busy.current = false;
      if (outcome.status === "account-changed") return;
      if (outcome.status === "succeeded") {
        if (mounted.current && active()) onLeft?.();
        // The board is no longer theirs to look at: go to where their cards went (Focus, Unsorted or a board). The panel may be gone
        // by now, because the board left the list while this was saving, so the move does not wait for it.
        // Only while the person is still where they were: a late answer does not pull them away from somewhere else.
        if (window.location.pathname === startedAt) router.push(outcome.value);
      } else if (mounted.current && active()) {
        setError(outcome.status === "failed" ? outcome.error : operationsText("unknown"));
      }
    });
  }

  if (!confirm) {
    return <button type="button" data-testid="leave-board" className={`${secondary} inline-flex items-center gap-2 text-danger`} onClick={() => setConfirm(true)}><LeaveGlyph className="size-5" />{t("leaveBoard")}</button>;
  }
  return (
    <span className="flex flex-col gap-1">
      <span data-color="orange" className="note flex flex-wrap items-center gap-2">
        <span>{t("leaveBoardAsk")}</span>
        {ownCards > 0 && <CardChoicePicker value={value} onChange={(next) => { setArmed(false); setValue(next); }} count={ownCards} boards={boards} canCreate={canCreate} options={["keep", "unsorted", "focus", "board", "delete"]} />}
        <Tool label={c("cancel")} disabled={pending} onClick={() => { setArmed(false); setConfirm(false); }}><CloseGlyph /></Tool>
        <Tool label={value.choice === "delete" && ownCards > 0 && !armed ? c("confirm") : value.choice === "delete" && ownCards > 0 ? choice("deleteConfirm") : c("confirm")} disabled={pending || (ownCards > 0 && !choiceReady(value))} onClick={() => { if (ownCards > 0 && value.choice === "delete" && !armed) setArmed(true); else leave(); }}><CheckGlyph /></Tool>
      </span>
      {pending && <span role="status" className="text-sm">{operationsText("pending")}</span>}
      {error && <span role="alert" className="text-sm text-danger">{error}</span>}
    </span>
  );
}

export function BoardSharingPanel({ boardId, active, onDirtyChange, shared, owner, canManage, userId, userEmail = "", suggestions = [], info, shareOrder = false, shareStyling = false, onDone }: {
  onDone?: () => void;
  active: () => boolean;
  onDirtyChange: (dirty: boolean) => void;
  shareOrder?: boolean; shareStyling?: boolean;
  boardId: string; shared: boolean; owner: boolean; canManage: boolean; userId: string; userEmail?: string; suggestions?: Suggestion[]; info: BoardSharingInfo;
}) {
  const t = useTranslations("boards");
  const c = useTranslations("common");
  const operationsText = useTranslations("formOperations");
  const [leaving, setLeaving] = useState(false);
  const [confirmShare, setConfirmShare] = useState<{ kind: "invite"; email: string } | { kind: "link" }>();
  const [published, setPublished] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<string>();
  const [email, setEmail] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, start] = useTrackedTransition();
  const invitation = useBoardInvitation({
    boardId, scope: `board-sharing:${boardId}:invite`, active,
    onShared: () => { setPublished(true); setConfirmShare(undefined); },
    onSaved: () => { if (active()) { setEmail(""); onDirtyChange(false); } },
    onFailure: () => onDirtyChange(true),
  });
  const boardLink = useBoardLink({
    boardId, active, onShared: () => { setPublished(true); setConfirmShare(undefined); },
  });
  const sharingChoice = useBoardSharingChoice(boardId, active);
  const action = useBoardSharingAction(boardId, active);
  const [together, setTogether] = useState({ order: shareOrder, styling: shareStyling });
  const toggle = (key: "order" | "styling", on: boolean) => {
    setTogether((was) => ({ ...was, [key]: on }));
    sharingChoice.save(key, on);
  };

  function run(action: () => Promise<void>) {
    setError(undefined);
    start(async () => {
      try {
        await action();
      } catch {
        setError(t("error"));
      }
    });
  }

  function copy(path: string) {
    setCopied(false);
    run(async () => {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      setCopied(true);
    });
  }

  const isShared = shared || published;
  if (!isShared && !owner) return null;

  const inviteResult = invitation.result;
  const resultText = inviteResult ? t(inviteResult.sent ? "inviteSent" : "inviteUnsent") : invitation.error;

  return (
    <section data-testid="board-sharing" className="flex flex-col gap-3 text-sm">
      {!isShared && (
        <div data-color="yellow" className="note relative flex flex-col gap-2 p-3 pe-10" aria-live="polite">
          <span aria-hidden data-frame="marker" className="frame" />
          <span aria-hidden className="pointer-events-none absolute -top-2 -end-2 z-10 flex size-9 rotate-12 items-center justify-center rounded-full border-2 border-[#fffdf5] bg-[#f7d15c] text-lg shadow-md"><Icon e="⚠️" /></span>
          <p>{t("shareWarning")}</p>
          {confirmShare && (
            <div className="flex gap-2">
              <Tool label={c("cancel")} disabled={pending || invitation.pending || boardLink.pending} onClick={() => setConfirmShare(undefined)}><CloseGlyph /></Tool>
              <Tool label={c("confirm")} disabled={pending || invitation.pending || boardLink.pending} onClick={() => {
                if (confirmShare.kind === "invite") {
                  if (invitation.send(confirmShare.email, true)) onDirtyChange(false);
                }
                else { setCopied(false); boardLink.create(true); }
              }}><CheckGlyph /></Tool>
            </div>
          )}
        </div>
      )}
      {isShared && <div data-color="green" className="board-chip note">
        <SectionHead label={t("members")}><PeopleGlyph /></SectionHead>
        <ul className="flex flex-col gap-1">
          {info.members.map((member) => (
            <li key={member.id} data-testid="board-member" className="flex flex-wrap items-center justify-between gap-1">
              <span className="flex items-center gap-2">
                <Avatar name={member.name || t("unknownMember")} url={member.avatar} size={26} />
                <span className="flex items-center gap-1"><Rich text={member.name || t("unknownMember")} />
                  {member.role === "owner" ? <CrownGlyph className="size-4" /> : member.role === "admin" ? <ShieldGlyph className="size-4" /> : null}
                  <span className="sr-only">({t(member.role === "owner" ? "ownerRole" : member.role === "admin" ? "adminRole" : "memberRole")})</span>
                </span>
              </span>
              {canManage && member.role !== "owner" && member.id !== userId && (
                confirmRemove === member.id ? (
                  <span className="flex flex-wrap items-center gap-1">
                    <span><Rich text={t("removeMemberAsk", { name: member.name || t("unknownMember") })} /></span>
                    <Tool label={c("cancel")} disabled={action.pending(`member:${member.id}`)} onClick={() => setConfirmRemove(undefined)}><CloseGlyph /></Tool>
                    <Tool label={c("confirm")} disabled={action.pending(`member:${member.id}`)} onClick={() => action.run(`member:${member.id}`, `${t("removeMember")}: ${member.name}`, `/api/form-saves/boards/${boardId}/members/remove`, { user: member.id }, () => setConfirmRemove(undefined))}><CheckGlyph /></Tool>
                  </span>
                ) : (
                  <span className="flex flex-wrap gap-1">
                    <Tool label={t(member.role === "admin" ? "demote" : "promote")} disabled={action.pending(`member:${member.id}`)} onClick={() => action.run(`member:${member.id}`, `${t(member.role === "admin" ? "demote" : "promote")}: ${member.name}`, `/api/form-saves/boards/${boardId}/members/role`, { user: member.id, role: member.role === "admin" ? "member" : "admin" })}>{member.role === "admin" ? <ShieldOffGlyph /> : <ShieldGlyph />}</Tool>
                    <Tool label={t("removeMember")} disabled={action.pending(`member:${member.id}`)} onClick={() => setConfirmRemove(member.id)}><UserMinusGlyph /></Tool>
                  </span>
                )
              )}
            </li>
          ))}
        </ul>
      </div>}

      {canManage && (
        <>
          {info.invites.length > 0 && (
            <div data-color="orange" className="board-chip note">
              <SectionHead label={t("pendingInvites")}><MailGlyph /></SectionHead>
              <ul>
                {info.invites.map((invite) => (
                  <li key={invite.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{invite.email}</span>
                    <Tool label={t("withdrawInvite")} disabled={action.pending(`invite:${invite.id}`)} onClick={() => action.run(`invite:${invite.id}`, `${t("withdrawInvite")}: ${invite.email}`, `/api/form-saves/invitations/board/${invite.id}/withdraw`, {})}><CloseGlyph /></Tool>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <form data-color="blue" className="board-chip note flex flex-wrap items-center gap-x-2 gap-y-1" onSubmit={(event) => {
            event.preventDefault();
            const address = email.trim();
            if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(address)) {
              invitation.clearResult();
              invitation.setError(t("inviteInvalid"));
            } else if (isShared) {
              if (invitation.send(address, false)) onDirtyChange(false);
            } else {
              invitation.clearResult();
              invitation.setError(undefined);
              setConfirmShare({ kind: "invite", email: address });
            }
          }}>
            <p className="flex basis-full items-center gap-2 font-medium"><MailGlyph className="size-4 shrink-0" />{t("shareByEmail")}</p>
            <div className="min-w-0 flex-1">
              <EmailCombobox value={email} onChange={(value) => { setEmail(value); onDirtyChange(!!value.trim()); }} onPick={(value) => { setEmail(value); onDirtyChange(!!value.trim()); }} suggestions={suggestions} user={userEmail} label={t("inviteEmail")} placeholder={t("inviteEmail")} readOnly={invitation.pending || !!confirmShare} className="w-full rounded-md border border-current/30 bg-transparent px-2 py-1.5" />
            </div>
            <Tool type="submit" label={t("inviteMember")} disabled={invitation.pending || !!confirmShare || !email.trim()}><SendGlyph /></Tool>
          </form>
          {invitation.pending && <p role="status">{operationsText(invitation.uncertain ? "unknown" : "pending")}</p>}
          {resultText && <p role="status" data-color="blue" className="board-chip note">{resultText}</p>}
          {inviteResult && (
            <div data-color="blue" className="board-chip note flex gap-2">
              <input readOnly aria-label={t("inviteLink")} value={new URL(inviteResult.path, window.location.origin).href} onFocus={(event) => event.target.select()} className="min-w-0 flex-1 rounded-md border border-current/30 bg-transparent px-2 py-1.5" />
              <Tool label={copied ? t("linkCopied") : t("copyLink")} onClick={() => copy(inviteResult.path)}>{copied ? <CheckGlyph /> : <CopyGlyph />}</Tool>
            </div>
          )}
          <div data-color="lilac" className="board-chip note flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-medium">{info.linkOn ? <LinkGlyph className="size-4 shrink-0" /> : <LinkOffGlyph className="size-4 shrink-0 opacity-60" />}{t("shareByLink")}</p>
              <p className="note-muted">{t(info.linkOn ? "linkActive" : "linkInactive")}</p>
            </div>
            <span className="flex gap-1">
              {info.linkOn
                ? <Tool label={t("replaceLink")} disabled={pending || boardLink.pending || action.pending("link") || !!confirmShare} onClick={() => { setCopied(false); boardLink.create(false); }}><RefreshGlyph /></Tool>
                : <button type="button" className={secondary} disabled={pending || boardLink.pending || action.pending("link") || !!confirmShare} onClick={() => { if (isShared) { setCopied(false); boardLink.create(false); } else setConfirmShare({ kind: "link" }); }}><LinkGlyph className="size-4" />{t("createLink")}</button>}
              {info.linkOn && <Tool label={t("disableLink")} disabled={pending || boardLink.pending || action.pending("link")} onClick={() => action.run("link", t("disableLink"), `/api/form-saves/boards/${boardId}/link/disable`, {}, boardLink.clear)}><LinkOffGlyph /></Tool>}
            </span>
          </div>
          {boardLink.pending && <p role="status">{operationsText(boardLink.uncertain ? "unknown" : "pending")}</p>}
          {boardLink.error && <p role="alert" className="text-danger">{boardLink.error}</p>}
          {boardLink.link && (
            <div data-color="lilac" className="board-chip note flex gap-2">
              <input readOnly aria-label={t("inviteLink")} value={new URL(boardLink.link, window.location.origin).href} onFocus={(event) => event.target.select()} className="min-w-0 flex-1 rounded-md border border-current/30 bg-transparent px-2 py-1.5" />
              <Tool label={copied ? t("linkCopied") : t("copyLink")} onClick={() => { if (boardLink.link) copy(boardLink.link); }}>{copied ? <CheckGlyph /> : <CopyGlyph />}</Tool>
            </div>
          )}
        </>
      )}
      {isShared && canManage && (
        <div data-color="green" data-testid="board-together" className="board-chip note flex flex-col gap-1">
          {(["order", "styling"] as const).map((key) => (
            <label key={key} className="flex min-h-9 cursor-pointer items-center gap-2">
              <Checkbox size={20} checked={together[key]} onChange={(e) => toggle(key, e.target.checked)} data-testid={`board-together-${key}`} />
              <span>{t(key === "order" ? "togetherOrder" : "togetherStyling")}</span>
            </label>
          ))}
          {sharingChoice.pending && <p role="status">{operationsText(sharingChoice.uncertain ? "unknown" : "pending")}</p>}
        </div>
      )}
      <div className="board-chip flex flex-wrap items-center justify-between gap-2">
        {!owner ? <LeaveBoard boardId={boardId} active={active} onLeft={onDone} onConfirming={setLeaving} ownCards={info.ownCards} boards={info.boards} canCreate={info.canCreateBoard} /> : <span />}
        {!leaving && <button type="button" onClick={onDone} className={`${primary} ms-auto`}>{t("done")}</button>}
      </div>
      {error && <p role="alert" data-color="pink" className="board-chip note text-danger">{error}</p>}
      {action.pendingAny && <p role="status">{operationsText(action.uncertain ? "unknown" : "pending")}</p>}
      {action.error && <p role="alert" data-color="pink" className="board-chip note text-danger">{action.error}</p>}
    </section>
  );
}
