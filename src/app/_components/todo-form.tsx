"use client";

import { useTrackedRouter, useTrackPending } from "./fetch-activity";
import { useActionState, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import type { FormState } from "../actions";
import { iconButton, primary, quiet, secondary } from "./buttons";
import { DateField } from "./date-field";
import { EmojiPicker } from "./emoji-picker";
import { FrameMark, LookNote } from "./frame";
import { LookPanel } from "./look-panel";
import { BrushGlyph } from "./glyphs";
import { Icon } from "./icon";
import { Rich } from "./rich";
import { useUnsaved } from "./unsaved";
import { hasDue, type Kind } from "@/lib/todos/kinds";
import { COLORS, PAPERS, SIZES, randomColor, type Color, type Frame, type Paper, type Size } from "@/lib/todos/notes";
import { inlineField } from "./form-field-styles";
import { Picker } from "./picker";
import { Sheet } from "./sheet";
import { validateTodo } from "@/lib/todos/validation";
import { postTrackedSave } from "@/lib/form-operations/client-request";
import { useOperationOwner } from "./operation-provider";

type Values = { title: string; description: string; dueDate: string; color?: Color; paper?: Paper; frame?: Frame | null; size?: Size | null; kind?: Kind; baseDescription?: string };
type Tracked = {
  scope: string;
  active: React.RefObject<boolean>;
  onOperationSaved?: () => void;
  /**
   * The form is done once it is submitted: the save carries on without it. The parent closes it and shows what was
   * submitted until the save finishes. A save that does not succeed is left to the save activity note and its Recover draft.
   */
  onSubmitted: (submitted: { operation: number; values: { title: string; description: string; dueDate: string; color: Color; paper: Paper; frame: Frame | null; size: Size | null; kind: Kind } }) => void;
  /** The save succeeded. Without this the form refreshes the page itself. */
  onSucceeded?: (operation: number) => void;
  onFailed?: (operation: number) => void;
} & ({ type: "create"; board: string | null; shared: boolean } | { type: "edit"; id: string });

export function TodoForm({
  action,
  initial = { title: "", description: "", dueDate: "" },
  version = 0,
  descriptionOnly = false,
  pickers = true,
  kind: fixedKind,
  chooseKind = false,
  submitLabel,
  onSaved,
  onCancel,
  tracked,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  initial?: Values;
  version?: number;
  descriptionOnly?: boolean;
  /** Color and paper choices. An existing todo has them on its own screen instead. */
  pickers?: boolean;
  /** The kind of the card being edited, which decides what the form asks for. */
  kind?: Kind;
  /** A new card is a todo or a note, chosen on the form. */
  chooseKind?: boolean;
  submitLabel: string;
  onSaved?: () => void;
  onCancel?: () => void;
  tracked?: Tracked;
}) {
  const t = useTranslations("form");
  const c = useTranslations("common");
  const look = useTranslations("look");
  const operationsText = useTranslations("formOperations");
  const errorsText = useTranslations("errors");
  const locale = useLocale();
  const owner = useOperationOwner();
  const router = useTrackedRouter();
  const [actionState, formAction, actionPending] = useActionState(action, {});
  const [trackedError, setTrackedError] = useState<string>();
  const [trackedState, setTrackedState] = useState<FormState>({});
  const [trackedPending, setTrackedPending] = useState(false);
  const [asking, setAsking] = useState(false);
  const busy = useRef(false);
  const submitted = useRef<number | null>(null);
  const state = tracked ? trackedState : actionState;
  useTrackPending(actionPending);
  const pending = actionPending || trackedPending;
  // Frozen when the form opens: a live refresh must not move the version this draft is based on.
  const [opened] = useState({ ...initial, version });
  const [color, setColor] = useState<Color>(() => initial.color ?? randomColor());
  const lookId = useId();
  const [paper, setPaper] = useState<Paper>(initial.paper ?? "plain");
  const [frame, setFrame] = useState<Frame | null>(initial.frame ?? null);
  const [size, setSize] = useState<Size | null>(initial.size ?? null);
  const [chosen, setChosen] = useState<Kind>(initial.kind ?? fixedKind ?? "todo");
  const values = state.values ?? opened;
  const base = state.conflict ?? { version: opened.version, description: opened.baseDescription ?? opened.description };

  const form = useRef<HTMLFormElement>(null);
  const title = useRef<HTMLInputElement>(null);
  const description = useRef<HTMLTextAreaElement>(null);
  useUnsaved(() => {
    if (!form.current || state.saved || pending) return false;
    const data = new FormData(form.current);
    // Browsers submit a textarea's line breaks as CRLF.
    const now = (name: string) => String(data.get(name) ?? "").replace(/\r\n/g, "\n");
    if (now("description") !== opened.description.replace(/\r\n/g, "\n")) return true;
    return !descriptionOnly && (now("title") !== opened.title || now("dueDate") !== opened.dueDate);
  });

  useEffect(() => {
    if (state.saved) onSaved?.();
  }, [state.saved, onSaved]);

  useLayoutEffect(() => owner.subscribe(() => {
    if (submitted.current !== null && !owner.getSnapshot().some((operation) => operation.id === submitted.current)) onCancel?.();
  }), [owner, onCancel]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    if (!tracked) return;
    event.preventDefault();
    if (busy.current) return;
    if (!owner.getAccountId()) {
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
    const snapshot = tracked.type === "create"
      ? { ...values, _recovery: "note-create", board: tracked.board ?? "", sharedBoard: String(tracked.shared) }
      : { ...values, _recovery: "note-edit", id: tracked.id, baseVersion: String(data.get("baseVersion") ?? ""), baseDescription: String(data.get("baseDescription") ?? "") };
    busy.current = true;
    setTrackedPending(true);
    setTrackedError(undefined);
    let conflict: FormState["conflict"];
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
            conflict = { version: result.conflict.version, description: result.conflict.description };
          }
          return { status: "failed", error: result.error };
        }
        if ("saved" in result && typeof result.saved === "number") return { status: "succeeded", value: undefined };
        return { status: "unknown" };
      },
    });
    submitted.current = operation.id;
    // The save goes on without the form, so what it does next does not depend on the form being there.
    void operation.settled.then((result) => {
      if (result.status === "succeeded") {
        tracked.onOperationSaved?.();
        if (tracked.onSucceeded) tracked.onSucceeded(operation.id);
        else router.refresh();
      } else {
        tracked.onFailed?.(operation.id);
      }
    });
    tracked.onSubmitted({
      operation: operation.id,
      values: { title: values.title, description: values.description, dueDate: values.dueDate, color, paper, frame, size, kind: chosen },
    });
  }

  function cancel() {
    if (tracked?.type === "edit" && owner.getSnapshot().some((operation) => operation.scope === tracked.scope && (operation.status === "pending" || operation.status === "unknown"))) setAsking(true);
    else onCancel?.();
  }

  return (
    <>
    <form
      ref={form}
      action={formAction}
      onSubmit={submit}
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
              {chooseKind && <span aria-hidden className="mx-1.5 h-5 w-px bg-current/25" />}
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
              <input ref={title} name="title" {...(pickers && { "data-autofocus": true })} dir="auto" aria-label={t("title")} placeholder={t("titlePlaceholder")} defaultValue={values.title} className={`${inlineField} min-w-0 font-hand text-2xl`} />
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
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      {state.conflict && (
        <div data-testid="conflict" className="rounded-lg bg-foreground/5 p-3 text-sm">
          <p className="mb-1 text-xs">{t("currentDescription")}</p>
          <p className="whitespace-pre-wrap break-words"><Rich text={state.conflict.description || t("empty")} /></p>
        </div>
      )}
      </fieldset>
      {trackedError && <p role="alert" className="text-sm text-danger">{trackedError}</p>}
      {trackedPending && !trackedError && <p role="status" className="text-sm">{operationsText("pending")}</p>}
      <div className={`flex gap-2 ${pickers && !descriptionOnly ? "flex-row-reverse" : ""}`}>
        <button disabled={pending} className={primary}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={cancel} className={pickers && !descriptionOnly ? quiet : secondary}>
            {c("cancel")}
          </button>
        )}
      </div>
    </form>
    {asking && (
      <Sheet title={operationsText("leaveTitle")} onClose={() => setAsking(false)}>
        <p className="mb-4 text-sm">{operationsText("leaveBody")}</p>
        <div className="flex justify-end gap-2">
          <button type="button" className={secondary} onClick={() => { setAsking(false); onCancel?.(); }}>{operationsText("leave")}</button>
          <button type="button" className={primary} data-autofocus onClick={() => setAsking(false)}>{operationsText("stay")}</button>
        </div>
      </Sheet>
    )}
    </>
  );
}
