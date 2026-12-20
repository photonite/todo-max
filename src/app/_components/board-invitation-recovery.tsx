"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { BoardInvitationDraft } from "@/lib/form-operations/board-invitation-client";
import { primary, secondary } from "./buttons";
import { Sheet } from "./sheet";
import { useBoardInvitation } from "./use-board-invitation";

export function BoardInvitationRecovery({ draft, onClose, onSaved }: {
  draft: BoardInvitationDraft; onClose: () => void; onSaved: () => void;
}) {
  const t = useTranslations("boards");
  const operationsText = useTranslations("formOperations");
  const active = useRef(true);
  const [email, setEmail] = useState(draft.email);
  const [asking, setAsking] = useState(false);
  const [saved, setSaved] = useState(false);
  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const invitation = useBoardInvitation({
    boardId: draft.board, scope: `board-sharing:${draft.board}:invite`, active: () => active.current,
    onSaved: () => { if (active.current) setSaved(true); else onSaved(); },
  });
  function close() {
    active.current = false;
    if (saved) onSaved();
    onClose();
  }
  function requestClose() {
    if (invitation.pending) setAsking(true);
    else close();
  }

  return (
    <>
      <Sheet title={t("shareByEmail")} onClose={requestClose}>
        <form className="flex flex-col gap-3" onSubmit={(event) => {
          event.preventDefault();
          const address = email.trim();
          if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(address)) invitation.setError(t("inviteInvalid"));
          else invitation.send(address, draft.shareFirst === "true");
        }}>
          <label className="flex flex-col gap-1">
            {t("inviteEmail")}
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} disabled={invitation.pending || saved} className="rounded-md border border-current/30 bg-transparent px-2 py-1.5" />
          </label>
          {invitation.pending && <p role="status">{operationsText(invitation.uncertain ? "unknown" : "pending")}</p>}
          {invitation.error && <p role="alert" className="text-danger">{invitation.error}</p>}
          {invitation.result && (
            <>
              <p role="status">{t(invitation.result.sent ? "inviteSent" : "inviteUnsent")}</p>
              <input readOnly aria-label={t("inviteLink")} value={new URL(invitation.result.path, window.location.origin).href} onFocus={(event) => event.target.select()} className="rounded-md border border-current/30 bg-transparent px-2 py-1.5" />
            </>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" className={secondary} onClick={requestClose}>{t("done")}</button>
            <button type="submit" className={primary} disabled={invitation.pending || saved || !email.trim()}>{t("inviteMember")}</button>
          </div>
        </form>
      </Sheet>
      {asking && (
        <Sheet title={operationsText("leaveTitle")} onClose={() => setAsking(false)}>
          <p className="mb-4 text-sm">{operationsText("leaveBody")}</p>
          <div className="flex justify-end gap-2">
            <button type="button" className={secondary} onClick={close}>{operationsText("leave")}</button>
            <button type="button" className={primary} data-autofocus onClick={() => setAsking(false)}>{operationsText("stay")}</button>
          </div>
        </Sheet>
      )}
    </>
  );
}
