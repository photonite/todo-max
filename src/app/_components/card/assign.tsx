"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useUnsaved } from "@/app/_components/saving/unsaved";
import { canAssign } from "../../../lib/todos/kinds";
import type { Todo } from "../../../lib/todos/view";
import type { Suggestion } from "../../../lib/sharing/suggestions";
import { postTrackedSave } from "../../../lib/form-operations/client-request";
import { EmailCombobox } from "@/app/_components/sharing/email-combobox";
import { Avatar } from "@/app/_components/ui/avatar";
import { CheckGlyph, CloseGlyph, UserMinusGlyph } from "@/app/_components/ui/glyphs";
import { secondary, smallIconButton } from "@/app/_components/ui/buttons";
import { Checkbox } from "@/app/_components/ui/checkbox";
import { Icon } from "@/app/_components/ui/icon";
import { Rich } from "@/app/_components/ui/rich";
import { useBackgroundSave } from "@/app/_components/saving/use-background-save";
import { useTrackedAction } from "@/app/_components/saving/use-tracked-action";

/** What the field for a new address completes from: the same as when sharing. */
export type Lookup = { suggestions: Suggestion[]; user: string };

/** Everyone on a todo, each with a tick for whether it's for them. Managers can also remove direct members. */
export function PeopleList({ todo, userId, lookup, assignOnly = false }: { todo: Todo; userId: string; lookup: Lookup; assignOnly?: boolean }) {
  const t = useTranslations("assign");
  const c = useTranslations("common");
  const operationsText = useTranslations("formOperations");
  const locale = useLocale();
  const router = useRouter();
  const save = useBackgroundSave();
  const [refreshing, startRefresh] = useTransition();
  const [removing, setRemoving] = useState<string>();
  const action = useTrackedAction(`todo:${todo.id}:assignment`);
  const pending = (key: string) => action.pending(key);
  function run(key: string, label: string, path: string, fields: Record<string, string>, onSuccess?: () => void) {
    action.run({ key, label, path, fields, rejected: c("tryAgain"), onSuccess: () => { setRemoving(undefined); onSuccess?.(); } });
  }

  // Assignment ticks update at once and save in order in the background, reverting only if the newest attempt fails.
  const assigned = new Set(todo.assignees.map((p) => p.id));
  const [draft, setDraft] = useState<Record<string, boolean>>({});
  const [landed, setLanded] = useState<Record<string, number>>({});
  const [wasRefreshing, setWasRefreshing] = useState(false);
  const attemptSeq = useRef(0);
  const latest = useRef<Record<string, number>>({});
  // Retire confirmed drafts once their confirming refresh commits, even if the server returned to its original value.
  if (refreshing !== wasRefreshing) {
    setWasRefreshing(refreshing);
    if (!refreshing && Object.keys(landed).length > 0) {
      setDraft((cur) => {
        const next = { ...cur };
        for (const [k, id] of Object.entries(landed)) {
          if (latest.current[k] === id) delete next[k];
        }
        return next;
      });
      setLanded({});
    }
  }
  function toggleAssign(key: string, label: string, path: string, fields: Record<string, string>, on: boolean) {
    action.clearError();
    const attempt = ++attemptSeq.current;
    latest.current[key] = attempt;
    setDraft((cur) => ({ ...cur, [key]: on }));
    const authErr = operationsText("authenticationError");
    const rejected = c("tryAgain");
    save({
      scope: `todo:${todo.id}:assignment:${key}`,
      label,
      authenticationError: authErr,
      order: `todo:${todo.id}:assignment:${key}`,
      repeatable: true,
      refresh: false,
      send: async (token) => {
        const body = new FormData();
        for (const [name, value] of Object.entries(fields)) body.set(name, value);
        const response = await postTrackedSave(path, token, locale, body);
        if (response.status === 401) return { status: "failed", error: authErr };
        if (response.status >= 400 && response.status < 500) return { status: "failed", error: rejected };
        if (!response.ok) return { status: "unknown" };
        return { status: "succeeded", value: undefined };
      },
      after: (outcome) => {
        if (outcome.status === "succeeded") {
          if (latest.current[key] === attempt) {
            setLanded((cur) => ({ ...cur, [key]: attempt }));
            startRefresh(() => router.refresh());
          }
        } else if (outcome.status === "failed" || outcome.status === "unknown") {
          if (latest.current[key] === attempt) setDraft((cur) => { const copy = { ...cur }; delete copy[key]; return copy; });
          action.setError(outcome.status === "failed" ? outcome.error : operationsText("unknown"));
        }
      },
    });
  }

  const [email, setEmail] = useState("");
  const [result, setResult] = useState<{ message?: string; path?: string }>();
  useUnsaved(() => email.trim() !== "");
  function invite(e: React.FormEvent) {
    e.preventDefault();
    if (action.pending("invite") || !email.trim()) return;
    action.clearError();
    setResult(undefined);
    action.run({
      key: "invite",
      label: t("inviteAssign"),
      path: `/api/form-saves/todos/${todo.id}/invite-and-assign`,
      fields: { email },
      rejected: c("tryAgain"),
      onSuccess: (value) => {
        if (!value || typeof value !== "object") return;
        const r = value as { error?: string; message?: string; path?: string };
        if (r.error) {
          action.setError(r.error);
          return;
        }
        setEmail("");
        setResult(r);
      },
    });
  }

  // Nobody is assigned to a note, so the list is only who is on it.
  const assignable = canAssign(todo.kind);
  return (
    <div data-testid="people-details" className="flex flex-col text-sm">
      {assignable && <p className="note-muted pb-1 text-xs"><Icon e="🎯" />{" "}{t("tick")}</p>}
      <ul className="flex flex-col">
        {todo.people.map((person, i) => {
          const me = person.id === userId;
          const member = todo.members.some((m) => m.id === person.id);
          return (
            <li key={person.id} data-testid={i === 0 ? "owner-row" : member ? "member" : "inherited"} className="flex items-center justify-between gap-2">
              <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg px-1 motion-safe:transition-colors hover:bg-foreground/[0.06]">
                {assignable && <Checkbox size={20} aria-label={t("assignTo", { name: me ? t("you") : person.name })} checked={draft[`person:${person.id}`] ?? assigned.has(person.id)} onChange={(e) => { const on = e.target.checked; toggleAssign(`person:${person.id}`, t("assignTo", { name: me ? t("you") : person.name }), `/api/form-saves/todos/${todo.id}/assignment`, { user: person.id, assigned: on ? "true" : "false" }, on); }} />}
                <Avatar name={person.name} url={person.avatar} size={26} />
                <span className="min-w-0 break-words">
                  <Rich text={me ? t("You") : person.name} />
                  {i === 0 && <span className="note-muted">{t("owner")}</span>}
                  {i > 0 && !member && <span className="note-muted text-xs">{t(todo.boardPeople.includes(person.id) ? "fromBoard" : "fromAbove")}</span>}
                </span>
              </label>
              {!assignOnly && todo.manages && member && (removing === person.id ? (
                <span className="flex items-center gap-1">
                  <button type="button" className={smallIconButton} disabled={pending(`remove:${person.id}`)} aria-label={t("remove")} data-tooltip={t("remove")} onClick={() => run(`remove:${person.id}`, t("removeTitle", { name: person.name }), `/api/form-saves/todos/${todo.id}/members/remove`, { user: person.id })}><CheckGlyph /></button>
                  <button type="button" className={smallIconButton} disabled={pending(`remove:${person.id}`)} aria-label={t("keep")} data-tooltip={t("keep")} onClick={() => setRemoving(undefined)}><CloseGlyph /></button>
                </span>
              ) : (
                <button type="button" className={smallIconButton} disabled={pending(`remove:${person.id}`)} aria-label={t("removeTitle", { name: person.name })} data-tooltip={t("remove")} onClick={() => setRemoving(person.id)}><UserMinusGlyph /></button>
              ))}
            </li>
          );
        })}
        {todo.invitees.map((invitee) => (
          <li key={invitee.id} data-testid="invitee">
            <label className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-lg px-1 motion-safe:transition-colors hover:bg-foreground/[0.06]">
              {assignable && <Checkbox size={20} aria-label={t("assignTo", { name: invitee.email })} checked={draft[`invite:${invitee.id}`] ?? invitee.assigned} onChange={(e) => { const on = e.target.checked; toggleAssign(`invite:${invitee.id}`, t("assignTo", { name: invitee.email }), `/api/form-saves/todos/${todo.id}/invite-assignment`, { invite: invitee.id, assigned: on ? "true" : "false" }, on); }} />}
              <span className="min-w-0 break-all">{invitee.email}<span className="note-muted text-xs">{t("invited")}</span></span>
            </label>
          </li>
        ))}
      </ul>
      {/* Where sharing is on the same panel, its box does this too. */}
      {assignOnly && todo.manages && (
        <form onSubmit={invite} noValidate className="flex flex-col gap-1 pt-1">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <EmailCombobox
                value={email}
                onChange={(value) => { setEmail(value); action.clearError(); }}
                onPick={(picked) => { setEmail(picked); action.clearError(); }}
                suggestions={lookup.suggestions.filter((s) => !todo.invitees.some((i) => i.email === s.email))}
                user={lookup.user}
                readOnly={pending("invite")}
                label={t("someoneNew")}
                placeholder={t("someoneNewPlaceholder")}
                className="h-10 w-full min-w-0 border-b border-dashed border-current/35 bg-transparent px-1 outline-none placeholder:text-current/50 focus:border-solid focus:border-current/70"
              />
            </div>
            {email.trim() && <button className={secondary} disabled={pending("invite")}>{t("inviteAssign")}</button>}
          </div>
          {email.trim() && <p className="note-muted text-xs">{t("emailed")}</p>}
          {result && (
            <div role="status" className="text-xs">
              <p>{result.message}</p>
              {result.path && <input readOnly value={`${window.location.origin}${result.path}`} aria-label={t("linkToSend")} onFocus={(e) => e.target.select()} className="mt-1 w-full rounded-lg border border-foreground/20 bg-transparent px-2 py-1" />}
            </div>
          )}
        </form>
      )}
      {action.error && <p role="alert" className="text-danger">{action.error}</p>}
    </div>
  );
}
