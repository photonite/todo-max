"use client";

import { useTranslations } from "next-intl";
import { useUnsaved } from "@/app/_components/saving/unsaved";
import type { Translate } from "../../../i18n/translate";

import { quiet, secondary, smallIconButton } from "@/app/_components/ui/buttons";
import { CheckGlyph, CloseGlyph, CopyGlyph, LinkGlyph, LinkOffGlyph, MailGlyph, RefreshGlyph, SendGlyph } from "@/app/_components/ui/glyphs";

import { useState } from "react";
import {
  type InviteResult, type InviteState,
} from "../../actions";
import type { Suggestion } from "../../../lib/sharing/suggestions";
import type { Todo } from "../../../lib/todos/view";
import { canAssign } from "../../../lib/todos/kinds";
import { PeopleList } from "@/app/_components/card/assign";
import { Checkbox } from "@/app/_components/ui/checkbox";
import { EmailCombobox } from "./email-combobox";
import { Icon } from "@/app/_components/ui/icon";
import { useTrackedAction } from "@/app/_components/saving/use-tracked-action";

// Small controls in a tight space: the plain font, and all the same height as the text fields.

const field = "h-10 w-full min-w-0 rounded-lg border border-foreground/20 bg-transparent px-3 text-sm";

function resultMessage(r: InviteResult, t: Translate) {
  const email = r.email;
  switch (r.status) {
    case "invalid":
    case "exists":
    case "member":
    case "error":
      return t(r.status, { email });
    case "created":
      switch (r.outcome) {
        case "sent":
        case "limited":
        case "failed":
        case "unconfigured":
          return t(r.outcome, { email });
        default:
          return t("invited", { email });
      }
  }
}

function LinkField({ path, label }: { path: string; label: string }) {
  const t = useTranslations("people");
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}${path}`;
  return (
    <div className="flex gap-2">
      <input readOnly value={url} aria-label={label} onFocus={(e) => e.target.select()} className={field} />
      <button type="button" className={smallIconButton} aria-label={copied ? t("copied") : t("copy")} data-tooltip={copied ? t("copied") : t("copy")} onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true), () => setCopied(false))}>
        {copied ? <CheckGlyph /> : <CopyGlyph />}
      </button>
    </div>
  );
}

export function PeoplePanel({
  todo,
  userId,
  warning,
  suggestions,
  user,
  onClose,
}: {
  todo: Todo;
  userId: string;
  /** What someone who is invited will be able to see. */
  warning: string;
  suggestions: Suggestion[];
  user: string;
  onClose: () => void;
}) {
  const t = useTranslations("people");
  const c = useTranslations("common");
  const [chips, setChips] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [notify, setNotify] = useState(true);
  const [assign, setAssign] = useState(false);
  const [link, setLink] = useState<string>();
  const action = useTrackedAction(`todo:${todo.id}:people`);
  const busy = action.pending("invite") || action.pending("withdraw") || action.pending("link");
  const [state, setState] = useState<InviteState>({});
  useUnsaved(() => chips.length > 0 || draft.trim() !== "");

  function add(values: string[]) {
    const fresh = values.map((v) => v.trim()).filter(Boolean);
    setChips((current) => [...new Set([...current, ...fresh])]);
  }

  function type(value: string) {
    // A comma or semicolon finishes an address; so does pasting a list.
    if (/[,;]/.test(value)) {
      const parts = value.split(/[,;]/);
      add(parts.slice(0, -1));
      setDraft(parts[parts.length - 1].trimStart());
    } else setDraft(value);
  }

  return (
    <div data-testid="people" className="flex flex-col gap-2 text-[13px]">
      <PeopleList todo={todo} userId={userId} lookup={{ suggestions, user }} />
      <ul className="flex flex-col empty:hidden">
        {todo.invites.map((i) => (
          <li key={i.id} data-testid="invite" className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate">{i.email}</span>
            <span className="flex shrink-0 items-center gap-1">
              <span className="text-xs opacity-60">{i.declined ? t("declined") : t("inviteStatus")}</span>
              <button type="button" className={smallIconButton} disabled={busy} aria-label={t("cancelInviteFor", { email: i.email })} data-tooltip={t("cancelInvite")} onClick={() => action.run({
                key: `withdraw:${i.id}`,
                label: t("cancelInvite"),
                path: `/api/form-saves/invitations/todo/${i.id}/withdraw`,
                repeatable: true,
                rejected: c("tryAgain"),
              })}><CloseGlyph /></button>
            </span>
          </li>
        ))}
      </ul>

      <p data-testid="activity-warning" className="rounded-md bg-amber-500/15 px-2 py-1 text-xs">
        {warning}
      </p>

      <form noValidate className="flex flex-col" onSubmit={(event) => {
        event.preventDefault();
        const addresses = [...chips, draft.trim()].filter(Boolean).join(",");
        if (!addresses || action.pending("invite")) return;
        action.run({
          key: "invite",
          label: t("invite"),
          path: `/api/form-saves/todos/${todo.id}/invitations`,
          fields: { email: addresses, notify: notify ? "on" : "off", assign: assign ? "on" : "off" },
          rejected: c("tryAgain"),
          onSuccess: (value) => {
            if (!value || typeof value !== "object") return;
            const next = value as InviteState;
            setState(next);
            if (!next.error) { setChips([]); setDraft(""); }
          },
        });
      }}>
        <p className="mb-1 flex items-center gap-2 font-medium"><MailGlyph className="size-4 shrink-0" />{t("shareByEmail")}</p>
        {chips.length > 0 && (
          <ul className="flex flex-wrap gap-1">
            {chips.map((chip) => (
              <li key={chip} data-testid="chip" className="flex max-w-full items-center gap-1 rounded-full bg-foreground/10 py-0.5 pe-1 ps-2">
                <span className="truncate">{chip}</span>
                <button type="button" aria-label={t("dontInviteFor", { email: chip })} data-tooltip={t("dontInvite")} className="px-1 opacity-60" onClick={() => setChips(chips.filter((x) => x !== chip))}>✕</button>
                <input type="hidden" name="email" value={chip} />
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
        <EmailCombobox
          value={draft}
          onChange={type}
          onPick={(email) => {
            add([email]);
            setDraft("");
          }}
          suggestions={suggestions.filter((s) => !chips.includes(s.email))}
          user={user}
        />
        </div>
          <button type="submit" className={smallIconButton} disabled={action.pending("invite") || (!chips.length && !draft.trim())} aria-label={action.pending("invite") ? t("inviting") : t("invite")} data-tooltip={action.pending("invite") ? t("inviting") : t("invite")}>
            <SendGlyph />
          </button>
        </div>
        <label className="flex min-h-10 items-center gap-2 self-start">
          <Checkbox size={18} name="notify" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          {t("emailThem")}
        </label>
        {canAssign(todo.kind) && (
          <label className="-mt-2 flex min-h-10 items-center gap-2 self-start">
            <Checkbox size={18} name="assign" checked={assign} onChange={(e) => setAssign(e.target.checked)} />
            <span><Icon e="🎯" /> {t("forThem")}</span>
          </label>
        )}
        {state.error && <p role="alert" className="text-danger">{state.error}</p>}
      </form>

      {state.results && (
        <ul className="flex flex-col gap-2">
          {state.results.map((r) => (
            <li key={r.email} data-testid="invite-result" className="flex flex-col gap-1">
              <p role="status">{resultMessage(r, t)}{r.status === "created" && r.assigned === true && t("theirs")}{r.status === "created" && r.assigned === false && t("notAssigned")}</p>
              {r.status === "created" && <LinkField path={r.path} label={t("linkFor", { email: r.email })} />}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2 border-t border-foreground/10 pt-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-medium">{todo.linkOn ? <LinkGlyph className="size-4 shrink-0" /> : <LinkOffGlyph className="size-4 shrink-0 opacity-60" />}{t("shareByLink")}</p>
            <p className="text-xs opacity-70">
              {todo.linkOn ? t("linkOn") : t("linkOff")}
            </p>
          </div>
          {!todo.linkOn ? (
            <button type="button" className={secondary} disabled={busy} onClick={() => action.run({
              key: "link",
              label: t("createLink"),
              path: `/api/form-saves/todos/${todo.id}/link/replace`,
              fields: { confirm: "yes" },
              order: `todo:${todo.id}:link`,
              rejected: c("tryAgain"),
              onSuccess: (value) => {
                if (value && typeof value === "object" && "path" in value && typeof value.path === "string") setLink(value.path);
              },
            })}><LinkGlyph className="size-4" />{t("createLink")}</button>
          ) : (
            <span className="flex shrink-0 gap-1">
              <button type="button" className={smallIconButton} disabled={busy} aria-label={t("newLink")} data-tooltip={t("newLink")} onClick={() => action.run({
                key: "link",
                label: t("newLink"),
                path: `/api/form-saves/todos/${todo.id}/link/replace`,
                fields: { confirm: "yes" },
              order: `todo:${todo.id}:link`,
                rejected: c("tryAgain"),
                onSuccess: (value) => {
                  if (value && typeof value === "object" && "path" in value && typeof value.path === "string") setLink(value.path);
                },
              })}><RefreshGlyph /></button>
              <button type="button" className={smallIconButton} disabled={busy} aria-label={t("turnOff")} data-tooltip={t("turnOff")} onClick={() => action.run({
                key: "link",
                label: t("turnOff"),
                path: `/api/form-saves/todos/${todo.id}/link/disable`,
                fields: { confirm: "yes" },
              order: `todo:${todo.id}:link`,
                repeatable: true,
                rejected: c("tryAgain"),
                onSuccess: () => setLink(undefined),
              })}><LinkOffGlyph /></button>
            </span>
          )}
        </div>
        {todo.linkOn && link && <LinkField path={link} label={t("inviteLink")} />}
      </div>

      <button type="button" className={`${quiet} self-center`} onClick={onClose}>{t("done")}</button>

      {action.error && <p role="alert" className="text-danger">{action.error}</p>}
    </div>
  );
}
