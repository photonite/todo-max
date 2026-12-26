"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { directionOf } from "../../../i18n/locales";
import { pickFiles, pickerConfig, preparePicker } from "../../../lib/google-drive/picker";
import { googleFile } from "../../../lib/todos/timeline";
import type { Todo } from "../../../lib/todos/view";
import { iconButton, smallIconButton } from "@/app/_components/ui/buttons";
import { Icon, type IconName } from "@/app/_components/ui/icon";
import { Rich } from "@/app/_components/ui/rich";
import { useUnsaved } from "@/app/_components/saving/unsaved";
import { RESET_TODO } from "./close-todo";
import { useAttachmentSave } from "./use-attachment-save";
import { useTrackedAction } from "@/app/_components/saving/use-tracked-action";
import { fieldError } from "@/app/_components/ui/form-field-styles";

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
  const t = useTranslations("attach");
  const locale = useLocale();
  const c = useTranslations("common");
  const [asking, setAsking] = useState(false);
  const action = useTrackedAction(`attachment:${attachment.id}`);
  const pending = action.pending("delete");
  function remove() {
    action.run({
      key: "delete",
      label: t("removeTitle", { name: attachment.name }),
      path: `/api/form-saves/attachments/${attachment.id}/delete`,
      rejected: t("tryAgain"),
      onSuccess: () => setAsking(false),
    });
  }
  return (
    <li data-testid="attachment" dir={directionOf(locale)} className="flex items-center gap-1 text-sm">
      <a href={attachment.url} target="_blank" rel="noopener noreferrer" className="slip flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-1">
        <AttachmentMark url={attachment.url} />
        <span dir="auto" className="min-w-0 break-words"><Rich text={attachment.name} /></span>
      </a>
      {asking ? (
        <>
          <button type="button" className={smallIconButton} disabled={pending} aria-label={c("confirm")} data-tooltip={t("confirmRemove")} onClick={remove}><Icon e="✅" /></button>
          <button type="button" className={smallIconButton} disabled={pending} aria-label={c("cancel")} data-tooltip={c("cancel")} onClick={() => setAsking(false)}><Icon e="✖️" /></button>
        </>
      ) : (
        removable && <button type="button" className={smallIconButton} aria-label={t("removeTitle", { name: attachment.name })} data-tooltip={t("remove")} onClick={() => setAsking(true)}><Icon e="🗑️" /></button>
      )}
      {action.error && <span role="alert" className="text-xs text-danger">{action.error}</span>}
    </li>
  );
}

/** The files and pages a todo holds. */
export function Attachments({ todo, userId }: { todo: Todo; userId: string }) {
  const t = useTranslations("attach");
  if (!todo.attachments.length) return null;
  return (
    <ul data-testid="attachments" aria-label={t("list")} className="flex flex-col gap-1.5">
      {todo.attachments.map((a) => <Item key={a.id} attachment={a} removable={todo.manages || a.addedBy === userId} />)}
    </ul>
  );
}

/** Where an attachment is added: a pasted link, or files picked from Drive. */
export function AttachBox({ todoId, onDone, toggles, field, sendIcon }: { todoId: string; onDone: () => void; toggles: React.ReactNode; field: string; sendIcon: React.ReactNode }) {
  const t = useTranslations("attach");
  const operationsText = useTranslations("formOperations");
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [selecting, setSelecting] = useState(false);
  const choosing = useRef(false);
  const lifetime = useRef(0);
  useLayoutEffect(() => {
    lifetime.current++;
    const deactivate = () => { lifetime.current++; };
    window.addEventListener(RESET_TODO, deactivate);
    return () => { deactivate(); window.removeEventListener(RESET_TODO, deactivate); };
  }, []);
  const attachment = useAttachmentSave({
    todoId,
    captureActive: () => {
      const current = lifetime.current;
      return () => lifetime.current === current;
    },
    onSaved: onDone,
  });
  const pending = selecting || attachment.pending;
  useUnsaved(() => !attachment.pending && (url.trim() !== "" || name.trim() !== ""));
  const picker = pickerConfig();
  const configured = picker !== null;
  useEffect(() => { if (configured) preparePicker().catch(() => {}); }, [configured]);

  async function chooseFiles() {
    if (pending || choosing.current || !picker) return;
    choosing.current = true;
    setSelecting(true);
    setError(undefined);
    const current = lifetime.current;
    try {
      const files = await pickFiles(picker);
      if (lifetime.current === current) attachment.save(files);
    } catch {
      if (lifetime.current === current) setError(t("couldnt"));
    } finally {
      choosing.current = false;
      if (lifetime.current === current) {
        setSelecting(false);
      }
    }
  }

  return (
    <form
      data-testid="attach-box"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (url.trim()) attachment.save([{ name, url }]);
      }}
    >
      <div className="flex items-end gap-1">
        <fieldset disabled={pending} className="contents">{toggles}</fieldset>
        <input className={field} value={url} onChange={(e) => { setUrl(e.target.value); setError(undefined); attachment.clearError(); }} readOnly={pending} aria-label={t("link")} placeholder={t("paste")} autoFocus inputMode="url" />
        {picker && (
          <button type="button" className={iconButton} disabled={pending} aria-label={t("fromDrive")} data-tooltip={t("chooseDrive")} onClick={chooseFiles}>
            {driveLogo}
          </button>
        )}
        <button className={`${iconButton} ${picker ? "-ms-4" : ""}`} disabled={pending || !url.trim()} aria-label={t("attachLink")} data-tooltip={t("attachLink")}>{sendIcon}</button>
      </div>
      {url.trim() !== "" && (
        <input className={`${field} mt-2`} value={name} onChange={(e) => { setName(e.target.value); attachment.clearError(); }} readOnly={pending} aria-label={t("name")} placeholder={t("nameIt")} maxLength={200} />
      )}
      <p className="note-muted mt-1.5 px-1 text-[11px] leading-snug">{t("note")}</p>
      {attachment.pending && <p role="status" className="mt-1 px-1 text-xs">{operationsText(attachment.uncertain ? "unknown" : "pending")}</p>}
      {error && <p role="alert" className={fieldError}>{error}</p>}
      {attachment.error && <p role="alert" className={fieldError}>{attachment.error}</p>}
    </form>
  );
}
