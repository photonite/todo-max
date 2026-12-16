"use client";

import { useActionState, useState } from "react";
import { createShare } from "../actions";

const button = "rounded-md px-2 py-1 text-sm hover:bg-foreground/10 disabled:opacity-50";

export function SharePanel({ todoId, onClose }: { todoId: string; onClose: () => void }) {
  const [state, action, pending] = useActionState(createShare.bind(null, todoId), {});
  const [mode, setMode] = useState<"link" | "invite">("link");
  const [email, setEmail] = useState("");
  const [copied, setCopied] = useState(false);

  if (state.path) {
    const url = `${window.location.origin}${state.path}`;
    return (
      <div className="mt-3 flex flex-col gap-2 rounded-lg bg-foreground/5 p-3 text-sm">
        <p>Copy this link and send it. It won&apos;t be shown again.</p>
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
        <input type="email" name="email" aria-label="Email address" placeholder="Their Google email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-md border border-foreground/20 bg-transparent px-2 py-1" />
      )}
      {state.error && <p role="alert" className="text-red-600">{state.error}</p>}
      <div className="flex gap-1">
        <button className={button} disabled={pending}>Create link</button>
        <button type="button" className={button} onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}
