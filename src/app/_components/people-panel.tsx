"use client";

import { useActionState, useState, useTransition } from "react";
import {
  invitePeople, removeMember, replaceLink, turnOffLink, withdrawInvite,
  type InviteResult, type InviteState,
} from "../actions";
import type { Suggestion } from "@/lib/sharing/suggestions";
import type { Todo } from "@/lib/todos/view";
import { Avatar } from "./avatar";
import { Checkbox } from "./checkbox";
import { EmailCombobox } from "./email-combobox";

const button = "rounded-md px-2 py-1 text-sm hover:bg-foreground/10 disabled:opacity-50";
const field = "w-full rounded-md border border-foreground/20 bg-transparent px-2 py-1";

function resultMessage(r: InviteResult) {
  switch (r.status) {
    case "invalid":
      return `${r.email} isn't a valid email address.`;
    case "exists":
      return `${r.email} already has a pending invite.`;
    case "member":
      return `${r.email} is already on this todo.`;
    case "error":
      return `Couldn't invite ${r.email}. Please try again.`;
    case "created":
      switch (r.outcome) {
        case "sent":
          return `Invite sent to ${r.email}.`;
        case "limited":
          return `${r.email} is invited, but you've reached the limit of 20 invite emails a day. Send them this link.`;
        case "failed":
          return `${r.email} is invited, but we couldn't send the email. Send them this link.`;
        case "unconfigured":
          return `${r.email} is invited. Email isn't set up on this server, so send them this link.`;
        default:
          return `${r.email} is invited. Send them this link.`;
      }
  }
}

function LinkField({ path, label }: { path: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}${path}`;
  return (
    <div className="flex gap-1">
      <input readOnly value={url} aria-label={label} onFocus={(e) => e.target.select()} className={field} />
      <button type="button" className={button} onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true), () => setCopied(false))}>
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

export function PeoplePanel({
  todo,
  suggestions,
  user,
  onClose,
}: {
  todo: Todo;
  suggestions: Suggestion[];
  user: string;
  onClose: () => void;
}) {
  const [chips, setChips] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [notify, setNotify] = useState(true);
  const [error, setError] = useState<string>();
  const [link, setLink] = useState<string>();
  const [removing, setRemoving] = useState<string>();
  const [busy, startTransition] = useTransition();
  const [state, action, pending] = useActionState(async (prev: InviteState, form: FormData) => {
    const next = await invitePeople(todo.id, prev, form);
    if (!next.error) {
      setChips([]);
      setDraft("");
    }
    return next;
  }, {});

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

  function run(fn: () => Promise<void>) {
    setError(undefined);
    startTransition(async () => {
      try {
        await fn();
        setRemoving(undefined);
      } catch (e) {
        if (e && typeof e === "object" && "digest" in e && String(e.digest).startsWith("NEXT_REDIRECT")) throw e;
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <div data-testid="people" className="flex flex-col gap-3 text-sm">
      <ul className="flex flex-col gap-1">
        <li className="flex items-center justify-between">
          <span>You</span>
          <span className="text-xs opacity-60">owner</span>
        </li>
        {todo.members.map((m) => (
          <li key={m.id} data-testid="member" className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2"><Avatar name={m.name} url={m.avatar} /><span className="min-w-0 truncate">{m.name}</span></span>
            {removing === m.id ? (
              <span className="flex items-center gap-1">
                <button type="button" className={`${button} text-danger`} disabled={busy} onClick={() => run(() => removeMember(todo.id, m.id))}>Remove</button>
                <button type="button" className={button} disabled={busy} onClick={() => setRemoving(undefined)}>Keep</button>
              </span>
            ) : (
              <button type="button" className={button} disabled={busy} aria-label={`Remove ${m.name}`} data-tooltip="Remove" data-tooltip-side="left" onClick={() => setRemoving(m.id)}>✕</button>
            )}
          </li>
        ))}
        {todo.invites.map((i) => (
          <li key={i.id} data-testid="invite" className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate">{i.email}</span>
            <span className="flex shrink-0 items-center gap-1">
              <span className="text-xs opacity-60">{i.declined ? "declined" : "invited"}</span>
              <button type="button" className={button} disabled={busy} aria-label={`Cancel invite for ${i.email}`} data-tooltip="Cancel invite" data-tooltip-side="left" onClick={() => run(() => withdrawInvite(i.id))}>✕</button>
            </span>
          </li>
        ))}
      </ul>

      {todo.history.length > 0 && (
        <p data-testid="history-warning" className="rounded-md bg-amber-500/15 px-2 py-1">
          People who join will be able to see this todo&apos;s description history, including text you deleted.
        </p>
      )}

      <form action={action} noValidate className="flex flex-col gap-2">
        {chips.length > 0 && (
          <ul className="flex flex-wrap gap-1">
            {chips.map((c) => (
              <li key={c} data-testid="chip" className="flex max-w-full items-center gap-1 rounded-full bg-foreground/10 py-0.5 pr-1 pl-2">
                <span className="truncate">{c}</span>
                <button type="button" aria-label={`Don't invite ${c}`} data-tooltip="Don't invite" className="px-1 opacity-60" onClick={() => setChips(chips.filter((x) => x !== c))}>✕</button>
                <input type="hidden" name="email" value={c} />
              </li>
            ))}
          </ul>
        )}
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
        <label className="flex min-h-11 items-center gap-2">
          <Checkbox size={22} name="notify" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          Email them the invitation
        </label>
        {state.error && <p role="alert" className="text-danger">{state.error}</p>}
        <div>
          <button className={button} disabled={pending || (!chips.length && !draft.trim())}>
            {pending ? "Inviting..." : "Invite"}
          </button>
        </div>
      </form>

      {state.results && (
        <ul className="flex flex-col gap-2">
          {state.results.map((r) => (
            <li key={r.email} data-testid="invite-result" className="flex flex-col gap-1">
              <p role="status">{resultMessage(r)}</p>
              {r.status === "created" && <LinkField path={r.path} label={`Invite link for ${r.email}`} />}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2 border-t border-foreground/10 pt-3">
        <p className="font-medium">Invite link</p>
        <p className="text-xs opacity-70">
          {todo.linkOn
            ? "On. Anyone who has the link can join, see everyone's names and the description history, edit the description and tick this done. The link can't be shown again, but a new one switches off the old one."
            : "Off. A link lets anyone you send it to join this todo: they'll see everyone's names and the description history, and can edit the description and tick it done."}
        </p>
        {todo.linkOn && link && <LinkField path={link} label="Invite link" />}
        <div className="flex flex-wrap gap-1">
          <button type="button" className={button} disabled={busy} onClick={() => run(async () => setLink(await replaceLink(todo.id)))}>
            {todo.linkOn ? "Get a new link" : "Create link"}
          </button>
          {todo.linkOn && (
            <button type="button" className={button} disabled={busy} onClick={() => run(() => turnOffLink(todo.id))}>Turn off</button>
          )}
        </div>
      </div>

      {error && <p role="alert" className="text-danger">{error}</p>}
      <div className="flex justify-end">
        <button type="button" className={button} onClick={onClose}>Done</button>
      </div>
    </div>
  );
}
