"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  inviteBoardMember, leaveBoard, removeBoardMember, replaceBoardLink, setBoardMemberRole,
  setBoardSharing, shareBoard, turnOffBoardLink, withdrawBoardInvite,
} from "../(app)/board-sharing-actions";
import { primary, secondary, smallIconButton } from "./buttons";
import { CheckGlyph, CloseGlyph, CopyGlyph, CrownGlyph, LeaveGlyph, LinkGlyph, LinkOffGlyph, MailGlyph, PeopleGlyph, RefreshGlyph, SendGlyph, ShieldGlyph, ShieldOffGlyph, UserMinusGlyph } from "./glyphs";
import { Avatar } from "./avatar";
import { Checkbox } from "./checkbox";
import { EmailCombobox } from "./email-combobox";
import type { Suggestion } from "@/lib/sharing/suggestions";
import { Icon } from "./icon";
import { Rich } from "./rich";

export type BoardSharingInfo = {
  members: { id: string; name: string; avatar: string | null; role: "owner" | "admin" | "member" }[];
  invites: { id: string; email: string }[];
  linkOn: boolean;
};

/** A control that is only an icon: its meaning is in the label and tooltip. */
export function Tool({ label, onClick, disabled, type = "button", children }: { label: string; onClick?: () => void; disabled?: boolean; type?: "button" | "submit"; children: React.ReactNode }) {
  return <button type={type} aria-label={label} data-tooltip={label} disabled={disabled} onClick={onClick} className={smallIconButton}>{children}</button>;
}

/** What a note is about: its icon on a line of its own above the rows, centered over their avatars. */
function SectionHead({ label, children }: { label: string; children: React.ReactNode }) {
  return <div role="img" aria-label={label} data-tooltip={label} className="mb-1.5 flex border-b border-current/15 pb-1"><span className="flex w-[26px] justify-center">{children}</span></div>;
}

type InviteResult = Awaited<ReturnType<typeof inviteBoardMember>>;

/** Leaving a shared board, asked once before it happens: shown on both tabs of the board panel for a person who is not its owner. */
export function LeaveBoard({ boardId, onLeft }: { boardId: string; onLeft?: () => void }) {
  const t = useTranslations("boards");
  const c = useTranslations("common");
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  if (!confirm) {
    return <button type="button" data-testid="leave-board" className={`${secondary} inline-flex items-center gap-2 text-danger`} onClick={() => setConfirm(true)}><LeaveGlyph className="size-5" />{t("leaveBoard")}</button>;
  }
  return (
    <div data-color="orange" className="note flex flex-wrap items-center gap-2">
      <span>{t("leaveBoardAsk")}</span>
      <Tool label={c("cancel")} onClick={() => setConfirm(false)}><CloseGlyph /></Tool>
      <Tool label={c("confirm")} disabled={pending} onClick={() => start(async () => { await leaveBoard(boardId); onLeft?.(); router.push("/"); })}><CheckGlyph /></Tool>
    </div>
  );
}

export function BoardSharingPanel({ boardId, shared, owner, canManage, userId, userEmail = "", suggestions = [], info, shareOrder = false, shareStyling = false, onDone }: {
  onDone?: () => void;
  shareOrder?: boolean; shareStyling?: boolean;
  boardId: string; shared: boolean; owner: boolean; canManage: boolean; userId: string; userEmail?: string; suggestions?: Suggestion[]; info: BoardSharingInfo;
}) {
  const t = useTranslations("boards");
  const c = useTranslations("common");
  const [confirmShare, setConfirmShare] = useState<{ kind: "invite"; email: string } | { kind: "link" }>();
  const [published, setPublished] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<string>();
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<InviteResult>();
  const [link, setLink] = useState<string>();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const [together, setTogether] = useState({ order: shareOrder, styling: shareStyling });
  const toggle = (key: "order" | "styling", on: boolean) => {
    setTogether((was) => ({ ...was, [key]: on }));
    run(async () => {
      try {
        await setBoardSharing(boardId, { [key]: on });
      } catch (e) {
        setTogether((was) => ({ ...was, [key]: !on }));
        throw e;
      }
    });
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

  async function sendInvite(address: string) {
    const next = await inviteBoardMember(boardId, address);
    setResult(next);
    if (next.status === "created") setEmail("");
  }

  async function createLink() {
    setLink(await replaceBoardLink(boardId));
    setCopied(false);
  }

  const isShared = shared || published;
  if (!isShared && !owner) return null;

  const resultText = result?.status === "created"
    ? result.outcome === "sent" ? t("inviteSent") : t("inviteUnsent")
    : result?.status === "invalid" ? t("inviteInvalid")
    : result?.status === "exists" ? t("inviteExists")
    : result?.status === "member" ? t("inviteMemberExists")
    : result?.status === "error" ? t("error")
    : undefined;

  return (
    <section data-testid="board-sharing" className="flex flex-col gap-3 text-sm">
      {!isShared && (
        <div data-color="yellow" className="note relative flex flex-col gap-2 p-3 pe-10" aria-live="polite">
          <span aria-hidden data-frame="marker" className="frame" />
          <span aria-hidden className="pointer-events-none absolute -top-2 -end-2 z-10 flex size-9 rotate-12 items-center justify-center rounded-full border-2 border-[#fffdf5] bg-[#f7d15c] text-lg shadow-md"><Icon e="⚠️" /></span>
          <p>{t("shareWarning")}</p>
          {confirmShare && (
            <div className="flex gap-2">
              <Tool label={c("cancel")} disabled={pending} onClick={() => setConfirmShare(undefined)}><CloseGlyph /></Tool>
              <Tool label={c("confirm")} disabled={pending} onClick={() => run(async () => {
                await shareBoard(boardId);
                setPublished(true);
                setConfirmShare(undefined);
                if (confirmShare.kind === "invite") await sendInvite(confirmShare.email);
                else await createLink();
              })}><CheckGlyph /></Tool>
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
                    <Tool label={c("cancel")} onClick={() => setConfirmRemove(undefined)}><CloseGlyph /></Tool>
                    <Tool label={c("confirm")} disabled={pending} onClick={() => run(async () => { await removeBoardMember(boardId, member.id); setConfirmRemove(undefined); })}><CheckGlyph /></Tool>
                  </span>
                ) : (
                  <span className="flex flex-wrap gap-1">
                    <Tool label={t(member.role === "admin" ? "demote" : "promote")} disabled={pending} onClick={() => run(() => setBoardMemberRole(boardId, member.id, member.role === "admin" ? "member" : "admin"))}>{member.role === "admin" ? <ShieldOffGlyph /> : <ShieldGlyph />}</Tool>
                    <Tool label={t("removeMember")} disabled={pending} onClick={() => setConfirmRemove(member.id)}><UserMinusGlyph /></Tool>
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
                    <Tool label={t("withdrawInvite")} disabled={pending} onClick={() => run(() => withdrawBoardInvite(invite.id))}><CloseGlyph /></Tool>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <form data-color="blue" className="board-chip note flex flex-wrap items-center gap-x-2 gap-y-1" onSubmit={(event) => {
            event.preventDefault();
            const address = email.trim();
            if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(address)) {
              setResult({ status: "invalid" });
            } else if (isShared) {
              run(() => sendInvite(address));
            } else {
              setResult(undefined);
              setConfirmShare({ kind: "invite", email: address });
            }
          }}>
            <p className="flex basis-full items-center gap-2 font-medium"><MailGlyph className="size-4 shrink-0" />{t("shareByEmail")}</p>
            <div className="min-w-0 flex-1">
              <EmailCombobox value={email} onChange={setEmail} onPick={setEmail} suggestions={suggestions} user={userEmail} label={t("inviteEmail")} placeholder={t("inviteEmail")} readOnly={pending || !!confirmShare} className="w-full rounded-md border border-current/30 bg-transparent px-2 py-1.5" />
            </div>
            <Tool type="submit" label={t("inviteMember")} disabled={pending || !!confirmShare || !email.trim()}><SendGlyph /></Tool>
          </form>
          {resultText && <p role="status" data-color="blue" className="board-chip note">{resultText}</p>}
          {result?.status === "created" && (
            <div data-color="blue" className="board-chip note flex gap-2">
              <input readOnly aria-label={t("inviteLink")} value={new URL(result.path, window.location.origin).href} onFocus={(event) => event.target.select()} className="min-w-0 flex-1 rounded-md border border-current/30 bg-transparent px-2 py-1.5" />
              <Tool label={copied ? t("linkCopied") : t("copyLink")} onClick={() => copy(result.path)}>{copied ? <CheckGlyph /> : <CopyGlyph />}</Tool>
            </div>
          )}
          <div data-color="lilac" className="board-chip note flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-medium">{info.linkOn ? <LinkGlyph className="size-4 shrink-0" /> : <LinkOffGlyph className="size-4 shrink-0 opacity-60" />}{t("shareByLink")}</p>
              <p className="note-muted">{t(info.linkOn ? "linkActive" : "linkInactive")}</p>
            </div>
            <span className="flex gap-1">
              {info.linkOn
                ? <Tool label={t("replaceLink")} disabled={pending || !!confirmShare} onClick={() => run(createLink)}><RefreshGlyph /></Tool>
                : <button type="button" className={secondary} disabled={pending || !!confirmShare} onClick={() => isShared ? run(createLink) : setConfirmShare({ kind: "link" })}><LinkGlyph className="size-4" />{t("createLink")}</button>}
              {info.linkOn && <Tool label={t("disableLink")} disabled={pending} onClick={() => run(async () => { await turnOffBoardLink(boardId); setLink(undefined); })}><LinkOffGlyph /></Tool>}
            </span>
          </div>
          {link && (
            <div data-color="lilac" className="board-chip note flex gap-2">
              <input readOnly aria-label={t("inviteLink")} value={new URL(link, window.location.origin).href} onFocus={(event) => event.target.select()} className="min-w-0 flex-1 rounded-md border border-current/30 bg-transparent px-2 py-1.5" />
              <Tool label={copied ? t("linkCopied") : t("copyLink")} onClick={() => copy(link)}>{copied ? <CheckGlyph /> : <CopyGlyph />}</Tool>
            </div>
          )}
        </>
      )}
      {isShared && canManage && (
        <div data-color="green" data-testid="board-together" className="board-chip note flex flex-col gap-1">
          {(["order", "styling"] as const).map((key) => (
            <label key={key} className="flex min-h-9 cursor-pointer items-center gap-2">
              <Checkbox size={20} checked={together[key]} disabled={pending} onChange={(e) => toggle(key, e.target.checked)} data-testid={`board-together-${key}`} />
              <span>{t(key === "order" ? "togetherOrder" : "togetherStyling")}</span>
            </label>
          ))}
        </div>
      )}
      <div className="board-chip flex flex-wrap items-center justify-between gap-2">
        {!owner ? <LeaveBoard boardId={boardId} onLeft={onDone} /> : <span />}
        <button type="button" onClick={onDone} className={`${primary} ms-auto`}>{t("done")}</button>
      </div>
      {error && <p role="alert" data-color="pink" className="board-chip note text-danger">{error}</p>}
    </section>
  );
}
