"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { FormState } from "../actions";
import { iconButton, primary, quiet, secondary } from "./buttons";
import { DateField } from "./date-field";
import { EmojiPicker } from "./emoji-picker";
import { FrameMark, FramePicker } from "./frame";
import { Icon } from "./icon";
import { Rich } from "./rich";
import { useUnsaved } from "./unsaved";
import { hasDue, type Kind } from "@/lib/todos/kinds";
import { COLORS, PAPERS, SIZES, randomColor, type Color, type Frame, type Paper, type Size } from "@/lib/todos/notes";

type Values = { title: string; description: string; dueDate: string; color?: Color; paper?: Paper };
// Editing in place: the text stays where it was, with a dashed line to say it can be written on.
const inline = "w-full rounded-none border-0 border-b border-dashed border-current/35 bg-transparent px-0 py-1 outline-none placeholder:text-current/50 focus:border-solid focus:border-current/70";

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
}) {
  const t = useTranslations("form");
  const c = useTranslations("common");
  const look = useTranslations("look");
  const [state, formAction, pending] = useActionState(action, {});
  // Frozen when the form opens: a live refresh must not move the version this draft is based on.
  const [opened] = useState({ ...initial, version });
  const [color, setColor] = useState<Color>(() => initial.color ?? randomColor());
  const [styling, setStyling] = useState(false);
  const [paper, setPaper] = useState<Paper>(initial.paper ?? "plain");
  const [frame, setFrame] = useState<Frame | null>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [chosen, setChosen] = useState<Kind>(fixedKind ?? "todo");
  const values = state.values ?? opened;
  const base = state.conflict ?? { version: opened.version, description: opened.description };

  const form = useRef<HTMLFormElement>(null);
  const title = useRef<HTMLInputElement>(null);
  const description = useRef<HTMLTextAreaElement>(null);
  useUnsaved(() => {
    if (!form.current || state.saved) return false;
    const data = new FormData(form.current);
    // Browsers submit a textarea's line breaks as CRLF.
    const now = (name: string) => String(data.get(name) ?? "").replace(/\r\n/g, "\n");
    if (now("description") !== opened.description.replace(/\r\n/g, "\n")) return true;
    return !descriptionOnly && (now("title") !== opened.title || now("dueDate") !== opened.dueDate);
  });

  useEffect(() => {
    if (state.saved) onSaved?.();
  }, [state.saved, onSaved]);

  return (
    <form
      ref={form}
      action={formAction}
      noValidate
      // A new todo is written on the note it will become.
      {...(pickers && !descriptionOnly && { "data-testid": "note-preview", "data-color": color, "data-paper": paper, "data-framed": frame ? "" : undefined })}
      className={pickers && !descriptionOnly ? "note taped flex flex-col gap-3 px-5 pt-7 pb-4" : "flex flex-col gap-3"}
    >
      {pickers && !descriptionOnly && <FrameMark frame={frame} />}
      {chooseKind && !descriptionOnly && (
        <>
          <input type="hidden" name="kind" value={chosen} />
          <div role="group" aria-label={t("kind")} data-testid="kind-choice" className="flex gap-0.5 pe-10">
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
      <input type="hidden" name="baseVersion" value={base.version} />
      <input type="hidden" name="baseDescription" value={base.description} />
      {descriptionOnly ? (
        <div className="flex items-end gap-1">
          <textarea ref={description} name="description" dir="auto" aria-label={t("description")} placeholder={t("descriptionPlaceholder")} rows={4} defaultValue={values.description} className={`${inline} text-xl leading-8`} />
          <EmojiPicker input={description} />
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <div className={`flex items-end gap-1 ${pickers ? "pe-10" : ""}`}>
              <input ref={title} name="title" {...(pickers && { "data-autofocus": true })} dir="auto" aria-label={t("title")} placeholder={t("titlePlaceholder")} defaultValue={values.title} className={`${inline} min-w-0 font-hand text-2xl`} />
              <EmojiPicker input={title} />
            </div>
            <div className="flex items-end gap-1">
              <textarea ref={description} name="description" dir="auto" aria-label={t("description")} placeholder={t("descriptionPlaceholder")} rows={3} defaultValue={values.description} className={`${inline} min-w-0 text-xl leading-8`} />
              <EmojiPicker input={description} />
            </div>
            {hasDue(chosen) && (
              <div className={pickers ? "ps-3" : ""}>
                <DateField name="dueDate" initial={values.dueDate} />
              </div>
            )}
          </div>
          {pickers && (
            <div className="flex flex-col border-t border-current/15 pt-1">
              <input type="hidden" name="color" value={color} />
              <input type="hidden" name="paper" value={paper} />
              {frame && <input type="hidden" name="frame" value={frame} />}
              {size && <input type="hidden" name="size" value={size} />}
              <button type="button" aria-expanded={styling} onClick={() => setStyling((v) => !v)} className="-mx-1 flex min-h-9 items-center gap-2 rounded-lg px-1 text-start text-sm hover:bg-foreground/[0.07]">
                <span aria-hidden data-color={color} data-paper={paper} className="block size-5 rounded-[5px] border border-current/30 bg-[var(--note)]" />
                {t("styleToggle")}
                <svg aria-hidden viewBox="0 0 24 24" className={`ms-auto size-4 motion-safe:transition-transform ${styling ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
              </button>
              {styling && (
                <>
              <div role="group" aria-label={look("color")} className="-mx-2 mt-1 flex flex-wrap">
                {COLORS.map((col) => (
                  <button key={col} type="button" aria-label={look(`colors.${col}`)} aria-pressed={col === color} data-tooltip={look(`colors.${col}`)} onClick={() => setColor(col)} className="group flex size-9 items-center justify-center rounded-full">
                    <span aria-hidden data-color={col} className={`block size-6 rounded-[50%_45%_55%_48%] border border-current/30 bg-[var(--note)] motion-safe:transition-transform group-hover:scale-110 ${col === color ? "ring-2 ring-[#262420]/80" : ""}`} />
                  </button>
                ))}
              </div>
              <div role="group" aria-label={look("paper")} className="-mx-2 mt-2 grid grid-cols-8">
                {PAPERS.map((p) => (
                  <button key={p} type="button" aria-label={look(`papers.${p}`)} aria-pressed={p === paper} data-tooltip={look(`papers.${p}`)} onClick={() => setPaper(p)} className="group flex size-9 items-center justify-center rounded-full">
                    <span aria-hidden data-color={color} data-paper={p} className={`block size-7 rounded-[5px] border border-current/30 bg-[var(--note)] motion-safe:transition-transform group-hover:scale-110 ${p === paper ? "ring-2 ring-[#262420]/80" : ""}`} />
                  </button>
                ))}
              </div>
              <div role="group" aria-label={look("size")} className="-mx-2 mt-2 flex">
                {([SIZES[0], null, SIZES[1]] as const).map((z) => (
                  <button key={z ?? "normal"} type="button" aria-label={look(z ?? "normal")} aria-pressed={z === size} data-tooltip={look(z ?? "normal")} onClick={() => setSize(z)} className="flex size-9 items-center justify-center rounded-full motion-safe:transition hover:scale-110 active:scale-95">
                    <span aria-hidden className={`m-auto flex size-6 items-center justify-center rounded-[4px] ${z === size ? "ring-2 ring-foreground" : ""}`}>
                      <span data-color={color} className={`block bg-[var(--note)] shadow-[0_0_0_1px_rgb(0_0_0/0.25)] ${z === "small" ? "h-2.5 w-3.5" : z === "large" ? "h-[18px] w-6" : "h-3.5 w-[18px]"}`} />
                    </span>
                  </button>
                ))}
              </div>
              <FramePicker value={frame} color={color} onPick={setFrame} className="-mx-2 mt-2" />
                </>
              )}
            </div>
          )}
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
      <div className={`flex gap-2 ${pickers && !descriptionOnly ? "flex-row-reverse" : ""}`}>
        <button disabled={pending} className={primary}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={pickers && !descriptionOnly ? quiet : secondary}>
            {c("cancel")}
          </button>
        )}
      </div>
    </form>
  );
}
