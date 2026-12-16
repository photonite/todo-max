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

// Small controls in a tight space: the plain font, and all the same height as the text fields.
const base = "inline-flex h-10 shrink-0 items-center justify-center rounded-lg text-sm disabled:pointer-events-none disabled:opacity-40";
const solid = `${base} min-w-20 bg-foreground/85 px-4 font-medium text-[var(--note)] hover:bg-foreground`;
const button = `${base} bg-foreground/[0.07] px-3 hover:bg-foreground/[0.14]`;
const icon = `${base} w-10 opacity-60 hover:bg-foreground/10 hover:opacity-100`;
const field = "h-10 w-full min-w-0 rounded-lg border border-foreground/20 bg-transparent px-3 text-sm";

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
    <div className="flex gap-2">
      <input readOnly value={url} aria-label={label} onFocus={(e) => e.target.select()} className={field} />
      <button type="button" className={button} onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true), () => setCopied(false))}>
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

export function PeoplePanel({
  todo,
  earlierText,
  suggestions,
  user,
  onClose,
}: {
  todo: Todo;
  /** Whether the activity holds titles or descriptions that have since changed. */
  earlierText: boolean;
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
    <div data-testid="people" className="flex flex-col gap-2 text-[13px]">
      <ul className="flex flex-col empty:hidden">
        {todo.members.map((m) => (
          <li key={m.id} data-testid="member" className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2"><Avatar name={m.name} url={m.avatar} /><span className="min-w-0 truncate">{m.name}</span></span>
            {removing === m.id ? (
              <span className="flex items-center gap-1">
                <button type="button" className={`${button} text-danger`} disabled={busy} onClick={() => run(() => removeMember(todo.id, m.id))}>Remove</button>
                <button type="button" className={button} disabled={busy} onClick={() => setRemoving(undefined)}>Keep</button>
              </span>
            ) : (
              <button type="button" className={icon} disabled={busy} aria-label={`Remove ${m.name}`} data-tooltip="Remove" onClick={() => setRemoving(m.id)}>✕</button>
            )}
          </li>
        ))}
        {todo.invites.map((i) => (
          <li key={i.id} data-testid="invite" className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate">{i.email}</span>
            <span className="flex shrink-0 items-center gap-1">
              <span className="text-xs opacity-60">{i.declined ? "declined" : "invited"}</span>
              <button type="button" className={icon} disabled={busy} aria-label={`Cancel invite for ${i.email}`} data-tooltip="Cancel invite" onClick={() => run(() => withdrawInvite(i.id))}>✕</button>
            </span>
          </li>
        ))}
      </ul>

      {earlierText && (
        <p data-testid="activity-warning" className="rounded-md bg-amber-500/15 px-2 py-1 text-xs">
          Anyone who joins can see past edits, including deleted text.
        </p>
      )}

      <form action={action} noValidate className="flex flex-col">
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
          <button className={solid} disabled={pending || (!chips.length && !draft.trim())}>
            {pending ? "Inviting..." : "Invite"}
          </button>
        </div>
        <label className="flex min-h-10 items-center gap-2 self-start">
          <Checkbox size={18} name="notify" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          Email them the invitation
        </label>
        {state.error && <p role="alert" className="text-danger">{state.error}</p>}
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
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium">Invite link</p>
            <p className="text-xs opacity-70">
              {todo.linkOn ? "On. Anyone who has it can join." : "Anyone who has it can join and edit this todo."}
            </p>
          </div>
          {!todo.linkOn && (
            <button type="button" className={button} disabled={busy} onClick={() => run(async () => setLink(await replaceLink(todo.id)))}>Create link</button>
          )}
        </div>
        {todo.linkOn && link && <LinkField path={link} label="Invite link" />}
        {todo.linkOn && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={button} disabled={busy} onClick={() => run(async () => setLink(await replaceLink(todo.id)))}>Get a new link</button>
            <button type="button" className={button} disabled={busy} onClick={() => run(() => turnOffLink(todo.id))}>Turn off</button>
          </div>
        )}
      </div>

      <button type="button" className="min-h-9 self-center rounded-lg px-4 text-xs opacity-70 hover:bg-foreground/[0.07] hover:opacity-100" onClick={onClose}>Done</button>

      {error && <p role="alert" className="text-danger">{error}</p>}
    </div>
  );
}
