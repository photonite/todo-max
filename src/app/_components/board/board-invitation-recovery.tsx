"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { BoardInvitationDraft } from "../../../lib/form-operations/board-invitation-client";
import { primary, secondary } from "@/app/_components/ui/buttons";
import { Sheet } from "@/app/_components/ui/sheet";
import { useBoardInvitation } from "@/app/_components/sharing/use-board-invitation";
import { boxField } from "@/app/_components/ui/form-field-styles";

export function BoardInvitationRecovery({ draft, onClose, onSaved }: {
  draft: BoardInvitationDraft; onClose: () => void; onSaved: () => void;
}) {
  const t = useTranslations("boards");
  const operationsText = useTranslations("formOperations");
  const active = useRef(true);
  const [email, setEmail] = useState(draft.email);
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

  return (
    <Sheet title={t("shareByEmail")} onClose={close}>
      <form className="flex flex-col gap-3" onSubmit={(event) => {
        event.preventDefault();
        const address = email.trim();
        if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(address)) invitation.setError(t("inviteInvalid"));
        else invitation.send(address, draft.shareFirst === "true");
      }}>
        <label className="flex flex-col gap-1">
          {t("inviteEmail")}
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} disabled={invitation.pending || saved} className={boxField} />
        </label>
        {invitation.pending && <p role="status">{operationsText(invitation.uncertain ? "unknown" : "pending")}</p>}
        {invitation.error && <p role="alert" className="text-danger">{invitation.error}</p>}
        {invitation.result && (
          <>
            <p role="status">{t(invitation.result.sent ? "inviteSent" : "inviteUnsent")}</p>
            <input readOnly aria-label={t("inviteLink")} value={new URL(invitation.result.path, window.location.origin).href} onFocus={(event) => event.target.select()} className={boxField} />
          </>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className={secondary} onClick={close}>{t("done")}</button>
          <button type="submit" className={primary} disabled={invitation.pending || saved || !email.trim()}>{t("inviteMember")}</button>
        </div>
      </form>
    </Sheet>
  );
}
