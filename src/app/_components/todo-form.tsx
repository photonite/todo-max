"use client";

import { useActionState, useEffect, useState } from "react";
import type { FormState } from "../actions";

type Values = { title: string; description: string; dueDate: string };
const field = "w-full rounded-lg border border-foreground/20 bg-transparent px-3 py-2";

export function TodoForm({
  action,
  initial = { title: "", description: "", dueDate: "" },
  version = 0,
  descriptionOnly = false,
  submitLabel,
  onSaved,
  onCancel,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  initial?: Values;
  version?: number;
  descriptionOnly?: boolean;
  submitLabel: string;
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  // Frozen when the form opens: a live refresh must not move the version this draft is based on.
  const [opened] = useState({ ...initial, version });
  const values = state.values ?? opened;
  const base = state.conflict ?? { version: opened.version, description: opened.description };

  useEffect(() => {
    if (state.saved) onSaved?.();
  }, [state.saved, onSaved]);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-2">
      <input type="hidden" name="baseVersion" value={base.version} />
      <input type="hidden" name="baseDescription" value={base.description} />
      {!descriptionOnly && (
        <input name="title" aria-label="Title" placeholder="What needs doing?" defaultValue={values.title} className={field} />
      )}
      <textarea name="description" aria-label="Description" placeholder="Description (optional)" rows={2} defaultValue={values.description} className={field} />
      {!descriptionOnly && (
        <label className="flex items-center gap-2 text-sm">
          Due date (optional)
          <input type="date" name="dueDate" defaultValue={values.dueDate} className={`${field} w-auto`} />
        </label>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      {state.conflict && (
        <div data-testid="conflict" className="rounded-lg bg-foreground/5 p-3 text-sm">
          <p className="mb-1 text-xs opacity-60">Current description</p>
          <p className="whitespace-pre-wrap break-words">{state.conflict.description || "(empty)"}</p>
        </div>
      )}
      <div className="flex gap-2">
        <button disabled={pending} className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50">
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-lg px-4 py-2 text-sm">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
