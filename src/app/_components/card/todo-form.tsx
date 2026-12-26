"use client";

import { useTrackedRouter } from "@/app/_components/saving/fetch-activity";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import { iconButton, primary, quiet, secondary } from "@/app/_components/ui/buttons";
import { DateField } from "./date-field";
import { EmojiPicker } from "./emoji-picker";
import { FrameMark, LookNote } from "./frame";
import { LookPanel } from "./look-panel";
import { AnotherGlyph, BrushGlyph, CancelGlyph, OpenGlyph, StickGlyph } from "@/app/_components/ui/glyphs";
import { Icon } from "@/app/_components/ui/icon";
import { Rich } from "@/app/_components/ui/rich";
import { useUnsaved } from "@/app/_components/saving/unsaved";
import { hasDue, type Kind } from "../../../lib/todos/kinds";
import { randomColor, type Color, type Frame, type Paper, type Size } from "../../../lib/todos/notes";
import { inlineField } from "@/app/_components/ui/form-field-styles";
import { Picker } from "@/app/_components/ui/picker";
import { validateTodo } from "../../../lib/todos/validation";
import { postTrackedSave } from "../../../lib/form-operations/client-request";
import { useOperationOwner } from "@/app/_components/saving/operation-provider";
import { toolDivider } from "@/app/_components/ui/class-names";

/** How a new card is stuck: back to the board, to write another on the same sheet, or to open its screen. */
export type SubmitMode = "stay" | "again" | "open";
/** The submit button that was pressed names the mode. Enter in a field presses the first one, which is "stay". */
export const submitModeOf = (submitter: { dataset?: DOMStringMap } | null | undefined): SubmitMode => {
  const mode = submitter?.dataset?.mode;
  return mode === "again" || mode === "open" ? mode : "stay";
};

type Values = { title: string; description: string; dueDate: string; color?: Color; paper?: Paper; frame?: Frame | null; size?: Size | null; kind?: Kind; baseDescription?: string };
export type EditConflict = { version: number; description: string; error: string; values: { title: string; description: string; dueDate: string; color: Color; paper: Paper; frame: Frame | null; size: Size | null; kind: Kind } };
type Tracked = {
  scope: string;
  active: React.RefObject<boolean>;
  onOperationSaved?: () => void;
  /**
   * The form is done once it is submitted: the save carries on without it. The parent closes it and shows what was
   * submitted until the save finishes. A save that does not succeed is left to the save activity note and its Recover draft.
   */
  onSubmitted: (submitted: { operation: number; mode: SubmitMode; /** The new card's id, chosen here so it can open before it is saved. */ id?: string; values: { title: string; description: string; dueDate: string; color: Color; paper: Paper; frame: Frame | null; size: Size | null; kind: Kind } }) => void;
  /** The save succeeded. Without this the form refreshes the page itself. */
  /** `id` is the new card's id, when the save created one. */
  onSucceeded?: (operation: number, id?: string) => void;
  onFailed?: (operation: number, conflict?: EditConflict) => void;
} & ({ type: "create"; board: string | null; shared: boolean } | { type: "edit"; id: string });

export function TodoForm({
  initial = { title: "", description: "", dueDate: "" },
  version = 0,
  conflict,
  descriptionOnly = false,
  pickers = true,
  kind: fixedKind,
  chooseKind = false,
  submitLabel,
  focusTitle = false,
  onCancel,
  tracked,
}: {
  initial?: Values;
  version?: number;
  conflict?: { version: number; description: string; error?: string };
  descriptionOnly?: boolean;
  /** Color and paper choices. An existing todo has them on its own screen instead. */
  pickers?: boolean;
  /** The kind of the card being edited, which decides what the form asks for. */
  kind?: Kind;
  /** A new card is a todo or a note, chosen on the form. */
  chooseKind?: boolean;
  submitLabel: string;
  /** Takes focus on the title when the form appears, for a fresh draft in a sheet that is already open. */
  focusTitle?: boolean;
  onCancel?: () => void;
  tracked: Tracked;
}) {
  const t = useTranslations("form");
  const c = useTranslations("common");
  const operationsText = useTranslations("formOperations");
  const errorsText = useTranslations("errors");
  const locale = useLocale();
  const owner = useOperationOwner();
  const router = useTrackedRouter();
  const [trackedError, setTrackedError] = useState<string>();
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const submitted = useRef<number | null>(null);
  // Frozen when the form opens: a live refresh must not move the version this draft is based on.
  const [opened] = useState({ ...initial, version });
  const [color, setColor] = useState<Color>(() => initial.color ?? randomColor());
  const lookId = useId();
  const [paper, setPaper] = useState<Paper>(initial.paper ?? "plain");
  const [frame, setFrame] = useState<Frame | null>(initial.frame ?? null);
  const [size, setSize] = useState<Size | null>(initial.size ?? null);
  const [chosen, setChosen] = useState<Kind>(initial.kind ?? fixedKind ?? "todo");
  const values = opened;
  const base = conflict ?? { version: opened.version, description: opened.baseDescription ?? opened.description };

  const creating = tracked.type === "create";
  const form = useRef<HTMLFormElement>(null);
  const title = useRef<HTMLInputElement>(null);
  const description = useRef<HTMLTextAreaElement>(null);
  useUnsaved(() => {
    if (!form.current || pending) return false;
    const data = new FormData(form.current);
    // Browsers submit a textarea's line breaks as CRLF.
    const now = (name: string) => String(data.get(name) ?? "").replace(/\r\n/g, "\n");
    if (now("description") !== opened.description.replace(/\r\n/g, "\n")) return true;
    return !descriptionOnly && (now("title") !== opened.title || now("dueDate") !== opened.dueDate);
  });

  useLayoutEffect(() => {
    if (focusTitle) title.current?.focus();
  }, [focusTitle]);
  const again = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => owner.subscribe(() => {
    if (submitted.current !== null && !owner.getSnapshot().some((operation) => operation.id === submitted.current)) onCancel?.();
  }), [owner, onCancel]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const mode = submitModeOf((event.nativeEvent as SubmitEvent).submitter);
    if (!owner.hasToken()) {
      setTrackedError(operationsText("authenticationError"));
      return;
    }
    if (tracked.type === "edit" && owner.getSnapshot().some((operation) => operation.scope === tracked.scope && (operation.status === "pending" || operation.status === "unknown"))) {
      setTrackedError(operationsText("alreadySaving"));
      return;
    }
    const data = new FormData(event.currentTarget);
    const values = {
      title: String(data.get("title") ?? ""),
      description: String(data.get("description") ?? ""),
      dueDate: String(data.get("dueDate") ?? ""),
      color, paper, frame: frame ?? "", size: size ?? "", kind: chosen,
    };
    // A form that cannot be saved as it is stays open to be fixed; only one that can be saved is sent and closed.
    const check = validateTodo({ title: descriptionOnly ? "x" : values.title, description: values.description, dueDate: values.dueDate }, errorsText);
    if (!check.ok) {
      setTrackedError(check.error);
      return;
    }
    const todoId = tracked.type === "create" ? crypto.randomUUID() : undefined;
    const snapshot = tracked.type === "create"
      ? { ...values, id: todoId!, _recovery: "note-create", board: tracked.board ?? "", sharedBoard: String(tracked.shared) }
      : { ...values, _recovery: "note-edit", id: tracked.id, baseVersion: String(data.get("baseVersion") ?? ""), baseDescription: String(data.get("baseDescription") ?? "") };
    busy.current = true;
    setPending(true);
    setTrackedError(undefined);
    const submittedValues = { title: values.title, description: values.description, dueDate: values.dueDate, color, paper, frame, size, kind: chosen };
    let editConflict: EditConflict | undefined;
    const operation = owner.start({
      scope: tracked.scope,
      label: `${submitLabel}: ${snapshot.title.trim()}`,
      snapshot,
      authenticationError: operationsText("authenticationError"),
      send: async (token) => {
        const body = new FormData();
        for (const [key, value] of Object.entries(snapshot)) {
          if (key === "_recovery" || (tracked.type === "edit" && ["id", "color", "paper", "frame", "size", "kind"].includes(key))) continue;
          body.set(key, value);
        }
        const path = tracked.type === "create" ? "/api/form-saves/todos" : `/api/form-saves/todos/${tracked.id}/edit`;
        const response = await postTrackedSave(path, token, locale, body);
        if (response.status === 401) return { status: "failed", error: operationsText("authenticationError") };
        if (response.status >= 400 && response.status < 500) return { status: "failed", error: operationsText("saveError") };
        if (!response.ok) return { status: "unknown" };
        const result: unknown = await response.json();
        if (!result || typeof result !== "object") return { status: "unknown" };
        if ("error" in result && typeof result.error === "string") {
          if ("conflict" in result && result.conflict && typeof result.conflict === "object"
            && "version" in result.conflict && typeof result.conflict.version === "number"
            && "description" in result.conflict && typeof result.conflict.description === "string") {
            editConflict = { version: result.conflict.version, description: result.conflict.description, error: result.error, values: submittedValues };
          }
          return { status: "failed", error: result.error };
        }
        if ("saved" in result && typeof result.saved === "number") return { status: "succeeded", value: "id" in result && typeof result.id === "string" ? result.id : undefined };
        return { status: "unknown" };
      },
    });
    submitted.current = operation.id;
    // The save goes on without the form, so what it does next does not depend on the form being there.
    void operation.settled.then((result) => {
      if (result.status === "succeeded") {
        tracked.onOperationSaved?.();
        if (tracked.onSucceeded) tracked.onSucceeded(operation.id, result.value);
        else router.refresh();
      } else {
        tracked.onFailed?.(operation.id, editConflict);
      }
    });
    tracked.onSubmitted({ operation: operation.id, mode, id: todoId, values: submittedValues });
  }

  function cancel() {
    onCancel?.();
  }

  return (
    <form
      ref={form}
      onSubmit={submit}
      // Cmd or Ctrl and Enter sticks the card and makes room for another, from any field.
      onKeyDown={tracked.type === "create" ? (e) => {
        if (e.key !== "Enter" || !(e.metaKey || e.ctrlKey) || e.nativeEvent.isComposing) return;
        e.preventDefault();
        if (!pending && again.current) e.currentTarget.requestSubmit(again.current);
      } : undefined}
      noValidate
      // A new todo is written on the note it will become.
      {...(pickers && !descriptionOnly && { "data-testid": "note-preview", "data-color": color, "data-paper": paper, "data-framed": frame ? "" : undefined })}
      className={pickers && !descriptionOnly ? "note taped flex flex-col gap-3 px-5 pt-7 pb-4" : "flex flex-col gap-3"}
    >
      <fieldset disabled={pending} className="contents">
      {pickers && !descriptionOnly && <FrameMark frame={frame} />}
      <input type="hidden" name="baseVersion" value={base.version} />
      <input type="hidden" name="baseDescription" value={base.description} />
      {pickers && !descriptionOnly && (
        <>
          <input type="hidden" name="color" value={color} />
          <input type="hidden" name="paper" value={paper} />
          {frame && <input type="hidden" name="frame" value={frame} />}
          {size && <input type="hidden" name="size" value={size} />}
        </>
      )}
      {(pickers || chooseKind) && !descriptionOnly && (
        <div className="flex items-center gap-1 pe-10">
          {chooseKind && (
            <>
              <input type="hidden" name="kind" value={chosen} />
              <div role="group" aria-label={t("kind")} data-testid="kind-choice" className="flex gap-0.5">
            {(["todo", "note"] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-label={t(k === "todo" ? "kindTodo" : "kindNote")}
                aria-pressed={chosen === k}
                data-tooltip={t(k === "todo" ? "kindTodo" : "kindNote")}
                data-testid={`kind-${k}`}
                onClick={() => setChosen(k)}
                className={`${iconButton} aria-pressed:before:bg-foreground/12 aria-pressed:ring-2 aria-pressed:ring-current/40`}
              >
                <Icon e={k === "todo" ? "☑️" : "📝"} className={k === "note" ? "text-[15px]" : ""} />
              </button>
            ))}
              </div>
            </>
          )}
          {pickers && (
            <>
              {chooseKind && <span aria-hidden className={toolDivider} />}
            <button type="button" aria-label={t("styleToggle")} popoverTarget={lookId} data-tooltip={t("styleToggle")} data-testid="look-toggle" className="flex h-11 items-center gap-0.5 rounded-xl px-2 hover:bg-foreground/[0.07] aria-expanded:bg-foreground/12 aria-expanded:ring-2 aria-expanded:ring-current/30">
              <LookNote color={color} paper={paper} size={size} frame={frame} />
              <BrushGlyph className="relative -ms-3 size-7 shrink-0 translate-y-2" />
            </button>
            </>
          )}
          <Picker id={lookId} data-testid="look-panel" className="style-menu min-w-[19rem] rounded-xl bg-white p-2 text-[#262420] shadow-xl ring-1 ring-black/10 [color-scheme:light]">
            <div className="flex flex-col gap-1.5">
              <LookPanel color={color} paper={paper} size={size} frame={frame} onColor={setColor} onPaper={setPaper} onSize={setSize} onFrame={setFrame} />
            </div>
          </Picker>
        </div>
      )}
      {descriptionOnly ? (
        <div className="flex items-end gap-1">
          <textarea ref={description} name="description" dir="auto" aria-label={t("description")} placeholder={t("descriptionPlaceholder")} rows={4} defaultValue={values.description} className={`${inlineField} text-xl leading-8`} />
          <EmojiPicker input={description} />
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <div className={`flex items-end gap-1 ${pickers ? "pe-10" : ""}`}>
              <input ref={title} name="title" {...(pickers && { "data-autofocus": true })} dir="auto" aria-label={t("title")} placeholder={t(chosen === "note" ? "titlePlaceholderNote" : "titlePlaceholder")} defaultValue={values.title} className={`${inlineField} min-w-0 font-hand text-2xl`} />
              <EmojiPicker input={title} />
            </div>
            <div className="flex items-end gap-1">
              <textarea ref={description} name="description" dir="auto" aria-label={t("description")} placeholder={t("descriptionPlaceholder")} rows={3} defaultValue={values.description} className={`${inlineField} min-w-0 text-xl leading-8`} />
              <EmojiPicker input={description} />
            </div>
            {hasDue(chosen) && (
              <div className={pickers ? "ps-3" : ""}>
                <DateField name="dueDate" initial={values.dueDate} />
              </div>
            )}
          </div>
        </>
      )}
      {conflict && (
        <div data-testid="conflict" className="rounded-lg bg-foreground/5 p-3 text-sm">
          <p className="mb-1 text-xs">{t("currentDescription")}</p>
          <p className="whitespace-pre-wrap break-words"><Rich text={conflict.description || t("empty")} /></p>
        </div>
      )}
      </fieldset>
      {(trackedError ?? conflict?.error) && <p role="alert" className="text-sm text-danger">{trackedError ?? conflict?.error}</p>}
      {pending && !trackedError && <p role="status" className="text-sm">{operationsText("pending")}</p>}
      <div className={`flex gap-2 ${pickers && !descriptionOnly ? "flex-row-reverse" : ""} ${creating ? "items-center" : ""}`}>
        {creating ? (
          <button disabled={pending} data-mode="stay" data-testid="stick" aria-label={submitLabel} data-tooltip={submitLabel} className={`${iconButton} !size-12`}>
            <StickGlyph className="size-11" />
          </button>
        ) : (
          <button disabled={pending} data-mode="stay" className={primary}>
            {submitLabel}
          </button>
        )}
        {/* After the primary button in the page, so Enter in a field still presses that one. */}
        {creating && (
          <>
            <button ref={again} disabled={pending} data-mode="again" data-testid="stick-again" aria-label={t("stickAgain")} data-tooltip={t("stickAgain")} className={iconButton}>
              <AnotherGlyph />
            </button>
            <button disabled={pending} data-mode="open" data-testid="stick-open" aria-label={t("stickOpen")} data-tooltip={t("stickOpen")} className={iconButton}>
              <OpenGlyph />
            </button>
          </>
        )}
        {onCancel && (creating ? (
          <button type="button" onClick={cancel} data-testid="cancel" aria-label={c("cancel")} data-tooltip={c("cancel")} className={iconButton}>
            <CancelGlyph />
          </button>
        ) : (
          <button type="button" onClick={cancel} className={pickers && !descriptionOnly ? quiet : secondary}>
            {c("cancel")}
          </button>
        ))}
      </div>
    </form>
  );
}
