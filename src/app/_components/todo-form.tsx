"use client";

import { useActionState, useEffect, useState } from "react";
import type { FormState } from "../actions";
import { primary, secondary } from "./buttons";
import { DateField } from "./date-field";
import { COLORS, PAPERS, randomColor, type Color, type Paper } from "@/lib/todos/notes";

type Values = { title: string; description: string; dueDate: string; color?: Color; paper?: Paper };
const field = "w-full rounded-md border border-current/25 bg-transparent px-3 py-2 placeholder:text-current/60";
// Editing in place: the text stays where it was, with a dashed line to say it can be written on.
const inline = "w-full rounded-none border-0 border-b border-dashed border-current/35 bg-transparent px-0 py-1 outline-none placeholder:text-current/50 focus:border-solid focus:border-current/70";

export function TodoForm({
  action,
  initial = { title: "", description: "", dueDate: "" },
  version = 0,
  descriptionOnly = false,
  pickers = true,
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
  submitLabel: string;
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  // Frozen when the form opens: a live refresh must not move the version this draft is based on.
  const [opened] = useState({ ...initial, version });
  const [color, setColor] = useState<Color>(() => initial.color ?? randomColor());
  const [paper, setPaper] = useState<Paper>(initial.paper ?? "plain");
  const values = state.values ?? opened;
  const base = state.conflict ?? { version: opened.version, description: opened.description };

  useEffect(() => {
    if (state.saved) onSaved?.();
  }, [state.saved, onSaved]);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-3">
      <input type="hidden" name="baseVersion" value={base.version} />
      <input type="hidden" name="baseDescription" value={base.description} />
      {descriptionOnly ? (
        <textarea name="description" aria-label="Description" placeholder="Description (optional)" rows={4} defaultValue={values.description} className={`${inline} text-xl leading-8`} />
      ) : (
        <>
          <div {...(pickers && { "data-testid": "note-preview", "data-color": color, "data-paper": paper })} className={pickers ? "note flex flex-col gap-2 p-3" : "flex flex-col gap-2"}>
            <input name="title" aria-label="Title" placeholder="What needs doing?" defaultValue={values.title} className={pickers ? `${field} border-transparent font-hand text-xl` : `${inline} font-hand text-2xl`} />
            <textarea name="description" aria-label="Description" placeholder="Description (optional)" rows={3} defaultValue={values.description} className={pickers ? `${field} border-transparent` : `${inline} text-xl leading-8`} />
            <div className={pickers ? "px-3" : ""}>
              <DateField name="dueDate" initial={values.dueDate} />
            </div>
          </div>
          {pickers && (
            <>
          <input type="hidden" name="color" value={color} />
          <input type="hidden" name="paper" value={paper} />
          <div role="group" aria-label="Color" className="flex justify-between">
            {COLORS.map((c) => (
              <button key={c} type="button" aria-label={c} aria-pressed={c === color} data-tooltip={c} onClick={() => setColor(c)} className="flex size-11 items-center justify-center rounded-full">
                <span aria-hidden data-color={c} className={`block size-8 rounded-full border border-foreground/20 bg-[var(--note)] ${c === color ? "ring-2 ring-foreground ring-offset-2 ring-offset-surface" : ""}`} />
              </button>
            ))}
          </div>
          <div role="group" aria-label="Paper" className="grid grid-cols-4 gap-2">
            {PAPERS.map((p) => (
              <button key={p} type="button" aria-pressed={p === paper} onClick={() => setPaper(p)} className={`flex min-h-11 flex-col items-center gap-1 rounded-lg p-1 text-xs capitalize ${p === paper ? "bg-foreground/10" : "hover:bg-foreground/5"}`}>
                <span aria-hidden data-color={color} data-paper={p} className="note block h-8 w-full" />
                {p}
              </button>
            ))}
          </div>
            </>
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
          <p className="mb-1 text-xs">Current description</p>
          <p className="whitespace-pre-wrap break-words">{state.conflict.description || "(empty)"}</p>
        </div>
      )}
      <div className="flex gap-2">
        <button disabled={pending} className={primary}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={secondary}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
