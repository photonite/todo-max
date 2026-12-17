"use client";

import { useState, useTransition } from "react";
import { inviteAndAssign, removeMember, setAssigned, setInviteAssigned } from "../actions";
import { useUnsaved } from "./unsaved";
import type { Todo } from "@/lib/todos/view";
import type { Suggestion } from "@/lib/sharing/suggestions";
import { EmailCombobox } from "./email-combobox";
import { Avatar } from "./avatar";
import { secondary, smallIconButton } from "./buttons";
import { Checkbox } from "./checkbox";
import { Icon } from "./icon";

/** What the field for a new address completes from: the same as when sharing. */
export type Lookup = { suggestions: Suggestion[]; user: string };

/** Everyone on a todo, each with a tick for whether it's for them. Managers can also remove direct members. */
export function PeopleList({ todo, userId, lookup, assignOnly = false }: { todo: Todo; userId: string; lookup: Lookup; assignOnly?: boolean }) {
  const [error, setError] = useState<string>();
  const [removing, setRemoving] = useState<string>();
  const [pending, startTransition] = useTransition();

  function run(fn: () => Promise<void>) {
    setError(undefined);
    startTransition(async () => {
      try {
        await fn();
        setRemoving(undefined);
      } catch {
        setError("Something went wrong. Please try again.");
      }
    });
  }

  const [email, setEmail] = useState("");
  const [result, setResult] = useState<{ message?: string; path?: string }>();
  useUnsaved(() => email.trim() !== "");
  function invite(e: React.FormEvent) {
    e.preventDefault();
    if (pending || !email.trim()) return;
    setError(undefined);
    setResult(undefined);
    startTransition(async () => {
      try {
        const r = await inviteAndAssign(todo.id, email);
        if (r.error) return setError(r.error);
        setEmail("");
        setResult(r);
      } catch {
        setError("Something went wrong. Please try again.");
      }
    });
  }

  const assigned = new Set(todo.assignees.map((p) => p.id));
  return (
    <div data-testid="people-details" className="flex flex-col text-sm">
      <p className="note-muted pb-1 text-xs"><Icon e="🎯" />{" "}Tick who this is for</p>
      <ul className="flex flex-col">
        {todo.people.map((person, i) => {
          const me = person.id === userId;
          const member = todo.members.some((m) => m.id === person.id);
          return (
            <li key={person.id} data-testid={i === 0 ? "owner-row" : member ? "member" : "inherited"} className="flex items-center justify-between gap-2">
              <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg px-1 motion-safe:transition-colors hover:bg-foreground/[0.06]">
                <Checkbox size={20} aria-label={`Assign to ${me ? "you" : person.name}`} checked={assigned.has(person.id)} disabled={pending} onChange={(e) => { const on = e.target.checked; run(() => setAssigned(todo.id, person.id, on)); }} />
                <Avatar name={person.name} url={person.avatar} size={26} />
                <span className="min-w-0 break-words">
                  {me ? "You" : person.name}
                  {i === 0 && <span className="note-muted"> · owner</span>}
                  {i > 0 && !member && <span className="note-muted text-xs"> · from the todo above</span>}
                </span>
              </label>
              {!assignOnly && todo.manages && member && (removing === person.id ? (
                <span className="flex items-center gap-1">
                  <button type="button" className={`${secondary} text-danger`} disabled={pending} onClick={() => run(() => removeMember(todo.id, person.id))}>Remove</button>
                  <button type="button" className={secondary} disabled={pending} onClick={() => setRemoving(undefined)}>Keep</button>
                </span>
              ) : (
                <button type="button" className={smallIconButton} disabled={pending} aria-label={`Remove ${person.name}`} data-tooltip="Remove" onClick={() => setRemoving(person.id)}>✕</button>
              ))}
            </li>
          );
        })}
        {todo.invitees.map((invitee) => (
          <li key={invitee.id} data-testid="invitee">
            <label className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-lg px-1 motion-safe:transition-colors hover:bg-foreground/[0.06]">
              <Checkbox size={20} aria-label={`Assign to ${invitee.email}`} checked={invitee.assigned} disabled={pending} onChange={(e) => { const on = e.target.checked; run(() => setInviteAssigned(todo.id, invitee.id, on)); }} />
              <span className="min-w-0 break-all">{invitee.email}<span className="note-muted text-xs"> · invited</span></span>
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
                onChange={(value) => { setEmail(value); setError(undefined); }}
                onPick={(picked) => { setEmail(picked); setError(undefined); }}
                suggestions={lookup.suggestions.filter((s) => !todo.invitees.some((i) => i.email === s.email))}
                user={lookup.user}
                readOnly={pending}
                label="Assign to someone new"
                placeholder="Assign to someone new…"
                className="h-10 w-full min-w-0 border-b border-dashed border-current/35 bg-transparent px-1 outline-none placeholder:text-current/50 focus:border-solid focus:border-current/70"
              />
            </div>
            {email.trim() && <button className={secondary} disabled={pending}>Invite &amp; assign</button>}
          </div>
          {email.trim() && <p className="note-muted text-xs">They&apos;ll be emailed an invite, and will see this, what has been said on it and everything under it.</p>}
          {result && (
            <div role="status" className="text-xs">
              <p>{result.message}</p>
              {result.path && <input readOnly value={`${window.location.origin}${result.path}`} aria-label="Invite link to send" onFocus={(e) => e.target.select()} className="mt-1 w-full rounded-lg border border-foreground/20 bg-transparent px-2 py-1" />}
            </div>
          )}
        </form>
      )}
      {error && <p role="alert" className="text-danger">{error}</p>}
    </div>
  );
}
