"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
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
  const lookId = useId();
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

  // Tapping outside the look panel only closes it: the click that follows must not reach the sheet behind and close the form.
  useEffect(() => {
    const panel = document.getElementById(lookId);
    if (!panel) return;
    let down: EventTarget | null = null;
    const swallow = (e: Event) => { e.stopPropagation(); e.preventDefault(); };
    const noted = (e: Event) => { down = e.target; };
    const toggled = (e: Event) => {
      if ((e as ToggleEvent).newState !== "closed" || !down || panel.contains(down as Node) || (down as Element).closest?.("[data-testid=look-toggle]")) return;
      document.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => document.removeEventListener("click", swallow, true), 500);
    };
    document.addEventListener("pointerdown", noted, true);
    panel.addEventListener("beforetoggle", toggled);
    return () => { document.removeEventListener("pointerdown", noted, true); panel.removeEventListener("beforetoggle", toggled); };
  }, [lookId]);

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
          <div id={lookId} popover="auto" data-testid="look-panel" className="style-menu min-w-[19rem] rounded-xl bg-white p-2 text-[#262420] shadow-xl ring-1 ring-black/10 [color-scheme:light]">
            <div className="flex flex-col gap-1.5">
              <LookPanel color={color} paper={paper} size={size} frame={frame} onColor={setColor} onPaper={setPaper} onSize={setSize} onFrame={setFrame} />
            </div>
          </div>
        </div>
      )}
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
