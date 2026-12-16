"use client";

import { useActionState, useState } from "react";
import { createShare, type ShareState } from "../actions";
import type { Suggestion } from "@/lib/sharing/suggestions";
import { EmailCombobox } from "./email-combobox";

function emailMessage({ to, outcome }: NonNullable<ShareState["email"]>) {
  switch (outcome) {
    case "sent":
      return `Invite sent to ${to}. You can also copy the link. It won't be shown again.`;
    case "limited":
      return "You've reached the limit of 20 invite emails a day. Copy this link and send it yourself. It won't be shown again.";
    case "failed":
      return "We couldn't send the email. Copy this link and send it yourself. It won't be shown again.";
    case "unconfigured":
      return "Email isn't set up on this server. Copy this link and send it yourself. It won't be shown again.";
  }
}

const button = "rounded-md px-2 py-1 text-sm hover:bg-foreground/10 disabled:opacity-50";

export function SharePanel({
  todoId,
  hasHistory,
  suggestions,
  user,
  onClose,
}: {
  todoId: string;
  hasHistory: boolean;
  suggestions: Suggestion[];
  user: string;
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState(createShare.bind(null, todoId), {});
  const [mode, setMode] = useState<"link" | "invite">("link");
  const [email, setEmail] = useState("");
  const [notify, setNotify] = useState(true);
  const [copied, setCopied] = useState(false);

  if (state.path) {
    const url = `${window.location.origin}${state.path}`;
    return (
      <div className="mt-3 flex flex-col gap-2 rounded-lg bg-foreground/5 p-3 text-sm">
        <p role="status">{state.email ? emailMessage(state.email) : "Copy this link and send it. It won't be shown again."}</p>
        <input readOnly value={url} aria-label="Share link" onFocus={(e) => e.target.select()} className="w-full rounded-md border border-foreground/20 bg-transparent px-2 py-1" />
        <div className="flex gap-1">
          <button
            className={button}
            onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true), () => setCopied(false))}
          >
            {copied ? "Copied" : "Copy link"}
          </button>
          <button className={button} onClick={onClose}>Close</button>
        </div>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="mt-3 flex flex-col gap-2 rounded-lg bg-foreground/5 p-3 text-sm">
      <label className="flex items-center gap-2">
        <input type="radio" name="mode" value="link" checked={mode === "link"} onChange={() => setMode("link")} />
        Anyone with the link
      </label>
      <label className="flex items-center gap-2">
        <input type="radio" name="mode" value="invite" checked={mode === "invite"} onChange={() => setMode("invite")} />
        Only a specific person
      </label>
      {mode === "invite" && (
        <>
          <EmailCombobox value={email} onChange={setEmail} suggestions={suggestions} user={user} />
          <label className="flex items-center gap-2">
            <input type="checkbox" name="notify" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
            Email them the invitation
          </label>
        </>
      )}
      {hasHistory && (
        <p data-testid="history-warning" className="rounded-md bg-amber-500/15 px-2 py-1">
          They&apos;ll be able to see this todo&apos;s description history, including text you deleted.
        </p>
      )}
      {state.error && <p role="alert" className="text-red-600">{state.error}</p>}
      <div className="flex gap-1">
        <button className={button} disabled={pending}>
          {mode === "invite" && notify ? (pending ? "Sending..." : "Send invite") : "Create link"}
        </button>
        <button type="button" className={button} onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}
