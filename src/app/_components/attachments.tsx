"use client";

import { useState, useTransition } from "react";
import { addAttachment, removeAttachment } from "../actions";
import { pickFiles, pickerConfig } from "@/lib/google-drive/picker";
import { googleFile } from "@/lib/todos/timeline";
import type { Todo } from "@/lib/todos/view";
import { iconButton, smallIconButton } from "./buttons";
import { Icon, type IconName } from "./icon";
import { Rich } from "./rich";
import { useUnsaved } from "./unsaved";

// Google's own mark, so it is not redrawn like the app's icons.
// eslint-disable-next-line @next/next/no-img-element
const driveLogo = <img src="/drive.svg" alt="" aria-hidden className="h-[18px] w-5 shrink-0" />;

const kindIcons: Record<NonNullable<ReturnType<typeof googleFile>>, IconName> = {
  "Google Doc": "📝", "Google Sheet": "📊", "Google Slides": "📽️", "Google Drive": "📁",
};

/** The icon an attachment wears, by where its link goes. */
export function AttachmentMark({ url }: { url: string }) {
  const kind = googleFile(new URL(url));
  return kind === "Google Drive" ? driveLogo : <Icon e={kind ? kindIcons[kind] : "🔗"} />;
}

function Item({ attachment, removable }: { attachment: Todo["attachments"][number]; removable: boolean }) {
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  function remove() {
    setFailed(false);
    startTransition(async () => {
      try {
        await removeAttachment(attachment.id);
      } catch {
        setFailed(true);
      }
    });
  }
  return (
    <li data-testid="attachment" className="flex items-center gap-1 text-sm">
      <a href={attachment.url} target="_blank" rel="noopener noreferrer" className="slip flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-1">
        <AttachmentMark url={attachment.url} />
        <span className="min-w-0 break-words"><Rich text={attachment.name} /></span>
      </a>
      {asking ? (
        <>
          <button type="button" className={smallIconButton} disabled={pending} aria-label="Confirm" data-tooltip="Yes, remove" onClick={remove}><Icon e="✅" /></button>
          <button type="button" className={smallIconButton} disabled={pending} aria-label="Cancel" data-tooltip="Cancel" onClick={() => setAsking(false)}><Icon e="✖️" /></button>
        </>
      ) : (
        removable && <button type="button" className={smallIconButton} aria-label={`Remove ${attachment.name}`} data-tooltip="Remove" onClick={() => setAsking(true)}><Icon e="🗑️" /></button>
      )}
      {failed && <span role="alert" className="text-xs text-danger">Try again.</span>}
    </li>
  );
}

/** The files and pages a todo holds. */
export function Attachments({ todo, userId }: { todo: Todo; userId: string }) {
  if (!todo.attachments.length) return null;
  return (
    <ul data-testid="attachments" aria-label="Attachments" className="flex flex-col gap-1.5">
      {todo.attachments.map((a) => <Item key={a.id} attachment={a} removable={todo.manages || a.addedBy === userId} />)}
    </ul>
  );
}

/** Where an attachment is added: a pasted link, or files picked from Drive. */
export function AttachBox({ todoId, onDone, toggles, field, sendIcon }: { todoId: string; onDone: () => void; toggles: React.ReactNode; field: string; sendIcon: React.ReactNode }) {
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  useUnsaved(() => url.trim() !== "" || name.trim() !== "");
  const picker = pickerConfig();

  function save(files: () => Promise<{ name: string; url: string }[]>) {
    if (pending) return;
    setError(undefined);
    startTransition(async () => {
      try {
        const list = await files();
        if (!list.length) return;
        for (const file of list) {
          const result = await addAttachment(todoId, file.name, file.url);
          if (result.error) return setError(result.error);
        }
        onDone();
      } catch {
        setError("Couldn't attach that. Please try again.");
      }
    });
  }

  return (
    <form
      data-testid="attach-box"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (url.trim()) save(async () => [{ name, url }]);
      }}
    >
      <div className="flex items-end gap-1">
        {toggles}
        <input className={field} value={url} onChange={(e) => { setUrl(e.target.value); setError(undefined); }} readOnly={pending} aria-label="Link" placeholder="Paste a link…" autoFocus inputMode="url" />
        {picker && (
          <button type="button" className={iconButton} disabled={pending} aria-label="From Drive" data-tooltip="Choose from Drive" onClick={() => save(() => pickFiles(picker))}>
            {driveLogo}
          </button>
        )}
        <button className={`${iconButton} ${picker ? "-ml-4" : ""}`} disabled={pending || !url.trim()} aria-label="Attach link" data-tooltip="Attach link">{sendIcon}</button>
      </div>
      {url.trim() !== "" && (
        <input className={`${field} mt-2`} value={name} onChange={(e) => setName(e.target.value)} readOnly={pending} aria-label="Name" placeholder="Name it (optional)" maxLength={200} />
      )}
      <p className="note-muted mt-1.5 px-1 text-[11px] leading-snug">Attaching doesn&apos;t share the file. Everyone on this todo will see its name.</p>
      {error && <p role="alert" className="mt-1 px-1 text-xs text-danger">{error}</p>}
    </form>
  );
}
