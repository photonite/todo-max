"use client";

import { useId, useState, useTransition } from "react";
import { removeSuggestion } from "../actions";
import { matchSuggestions, type Suggestion } from "@/lib/sharing/suggestions";

export function EmailCombobox({
  value,
  onChange,
  suggestions,
}: {
  value: string;
  onChange: (value: string) => void;
  suggestions: Suggestion[];
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  const matches = matchSuggestions(suggestions, value);
  const expanded = open && matches.length > 0;
  const current = expanded && active < matches.length ? active : -1;

  function choose(s: Suggestion) {
    onChange(s.email);
    setOpen(false);
    setActive(-1);
  }

  function remove(s: Suggestion) {
    setError(false);
    startTransition(async () => {
      try {
        await removeSuggestion(s.canonical);
      } catch (e) {
        if (e && typeof e === "object" && "digest" in e && String(e.digest).startsWith("NEXT_REDIRECT")) throw e;
        setError(true);
      }
    });
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && matches.length) {
      e.preventDefault();
      setOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive(current < 0 ? (step > 0 ? 0 : matches.length - 1) : (current + step + matches.length) % matches.length);
    } else if (e.key === "Enter" && current >= 0) {
      // Pick the suggestion; a second Enter submits the form.
      e.preventDefault();
      choose(matches[current]);
    } else if (e.key === "Escape" && expanded) {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    // Stays open while focus moves to a remove button, closes once it leaves altogether.
    <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <input
        type="email"
        name="email"
        role="combobox"
        aria-label="Email address"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={`${id}-list`}
        aria-activedescendant={current >= 0 ? `${id}-${current}` : undefined}
        autoComplete="off"
        placeholder="Their Google email"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="w-full rounded-md border border-foreground/20 bg-transparent px-2 py-1"
      />
      {expanded && (
        <ul id={`${id}-list`} role="listbox" aria-label="People you've invited" className="absolute inset-x-0 z-10 mt-1 rounded-lg border border-foreground/15 bg-background p-1 shadow-lg">
          {matches.map((s, i) => (
            <li key={s.canonical} role="presentation" className={`flex items-center rounded-md ${i === current ? "bg-foreground/10" : "hover:bg-foreground/5"}`}>
              <div
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === current}
                // Keep focus in the input while choosing with the mouse.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(s)}
                className="min-w-0 flex-1 cursor-pointer truncate px-2 py-1"
              >
                {s.email}
              </div>
              <button
                type="button"
                aria-label={`Remove ${s.email} from suggestions`}
                disabled={pending}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => remove(s)}
                className="px-2 py-1 opacity-50 hover:opacity-100"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" className="mt-1 text-red-600">Couldn&apos;t remove that address. Please try again.</p>}
    </div>
  );
}
