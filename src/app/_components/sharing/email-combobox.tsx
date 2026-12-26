"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { postTrackedSave } from "../../../lib/form-operations/client-request";
import { useBackgroundSave } from "@/app/_components/saving/use-background-save";
import { AccessError, connect, hasAccess, searchContacts, type Contact } from "../../../lib/google-contacts/client";
import { mergeSuggestions, type Suggestion } from "../../../lib/sharing/suggestions";
import { Rich } from "@/app/_components/ui/rich";

const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

type Item =
  | { kind: "remembered"; suggestion: Suggestion }
  | { kind: "contact"; contact: Contact }
  | { kind: "connect" };

const connectErrors: Record<AccessError["reason"], "blocked" | "failed" | null> = {
  declined: null,
  expired: null,
  blocked: "blocked",
  failed: "failed",
};

export function EmailCombobox({
  value,
  onChange,
  onPick,
  suggestions,
  user,
  label,
  placeholder,
  readOnly = false,
  className = "h-10 w-full rounded-lg border border-foreground/20 bg-transparent px-3 text-sm",
}: {
  label?: string;
  placeholder?: string;
  readOnly?: boolean;
  className?: string;
  value: string;
  onChange: (value: string) => void;
  /** Called with the address when a suggestion is chosen. */
  onPick: (email: string) => void;
  suggestions: Suggestion[];
  /** The signed-in user's address. */
  user: string;
}) {
  const t = useTranslations("combobox");
  const operationsText = useTranslations("formOperations");
  const locale = useLocale();
  const save = useBackgroundSave();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const pressing = useRef(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [error, setError] = useState<string | null>(null);
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set());
  const [connected, setConnected] = useState(() => !!clientId && hasAccess(user));
  const [result, setResult] = useState<{ query: string; contacts: Contact[]; failed: boolean } | null>(null);

  // Close on a click outside the form, but only once the click has landed: the list takes
  // up space, so closing it on press would move the button being pressed from under the pointer.
  useEffect(() => {
    if (!open) return;
    function onPointerDown() {
      pressing.current = true;
    }
    function onPointerEnd() {
      setTimeout(() => (pressing.current = false));
    }
    function onClick(e: MouseEvent) {
      if (!input.current?.form?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("pointerup", onPointerEnd, true);
    document.addEventListener("pointercancel", onPointerEnd, true);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("pointerup", onPointerEnd, true);
      document.removeEventListener("pointercancel", onPointerEnd, true);
      document.removeEventListener("click", onClick);
    };
  }, [open]);

  const query = value.trim();
  const searching = connected && open && query !== "";

  useEffect(() => {
    if (!searching) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchContacts(user, query, controller.signal).then(
        (contacts) => setResult({ query, contacts, failed: false }),
        (e) => {
          if (controller.signal.aborted) return;
          if (e instanceof AccessError && e.reason === "expired") setConnected(false);
          else setResult({ query, contacts: [], failed: true });
        },
      );
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searching, query, user]);

  const done = connected && query !== "" && result?.query === query ? result : null;
  const visibleSuggestions = removed.size ? suggestions.filter((s) => !removed.has(s.canonical)) : suggestions;
  const merged = mergeSuggestions(visibleSuggestions, value, done?.contacts ?? []);
  const matches: Item[] = [
    ...merged.remembered.map((suggestion) => ({ kind: "remembered" as const, suggestion })),
    ...merged.contacts.map((contact) => ({ kind: "contact" as const, contact })),
  ];
  // Once a whole address is typed and nothing matches it, stay out of the way of the form.
  const complete = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(query);
  const offer = !!clientId && !connected && (matches.length > 0 || !complete);
  const items: Item[] = offer ? [...matches, { kind: "connect" }] : matches;
  let message = error;
  if (!message && done && !matches.length && !complete)
    message = done.failed ? t("searchFailed") : done.contacts.length ? null : t("noMatch");

  const expanded = open && items.length > 0;
  const current = expanded && active < items.length ? active : -1;

  function search() {
    if (!clientId) return;
    setError(null);
    setActive(-1);
    connect(clientId, user).then(
      () => {
        setConnected(true);
        input.current?.focus();
        setOpen(true);
      },
      (e) => {
        {
          const key = connectErrors[e instanceof AccessError ? e.reason : "failed"];
          setError(key ? t(key) : null);
        }
        input.current?.focus();
      },
    );
  }

  function choose(item: Item) {
    if (item.kind === "connect") return search();
    onPick(item.kind === "remembered" ? item.suggestion.email : item.contact.email);
    setOpen(false);
    setActive(-1);
  }

  function remove(s: Suggestion) {
    setError(null);
    setRemoved((cur) => new Set(cur).add(s.canonical));
    const errors = { authentication: operationsText("authenticationError"), rejected: t("removeFailed") };
    save({
      scope: `suggestion-remove:${s.canonical}`,
      label: t("removeFrom", { email: s.email }),
      authenticationError: errors.authentication,
      repeatable: true,
      send: async (token) => {
        const body = new FormData();
        body.set("canonical", s.canonical);
        const response = await postTrackedSave("/api/form-saves/account/suggestion/remove", token, locale, body);
        if (response.status === 401) return { status: "failed", error: errors.authentication };
        if (response.status >= 400 && response.status < 500) return { status: "failed", error: errors.rejected };
        if (!response.ok) return { status: "unknown" };
        return { status: "succeeded", value: undefined };
      },
      after: (outcome) => {
        if (outcome.status === "failed") {
          setRemoved((cur) => new Set([...cur].filter((c) => c !== s.canonical)));
          setError(outcome.error);
        }
      },
    });
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      if (!items.length) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive(current < 0 ? (step > 0 ? 0 : items.length - 1) : (current + step + items.length) % items.length);
    } else if (e.key === "Enter" && current >= 0) {
      // Act on the highlighted row; Enter with nothing highlighted submits the form.
      e.preventDefault();
      choose(items[current]);
    } else if (e.key === "Escape" && (expanded || (open && message))) {
      e.preventDefault();
      setOpen(false);
    }
  }

  const key = (item: Item) =>
    item.kind === "connect" ? "connect" : item.kind === "remembered" ? `r:${item.suggestion.canonical}` : `c:${item.contact.email}`;

  return (
    <div
      onBlur={(e) => {
        // Focus leaving by keyboard closes the list. A pointer is handled by the click above.
        const next = e.relatedTarget as Node | null;
        if (!pressing.current && next && !input.current?.form?.contains(next)) setOpen(false);
      }}
    >
      <input
        ref={input}
        type="email"
        name="email"
        role="combobox"
        aria-label={label ?? t("email")}
        readOnly={readOnly}
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={`${id}-list`}
        aria-activedescendant={current >= 0 ? `${id}-${current}` : undefined}
        autoComplete="off"
        placeholder={placeholder ?? t("placeholder")}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setError(null);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => {
          if (connected && !hasAccess(user)) setConnected(false);
          setOpen(true);
        }}
        onClick={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className={className}
      />
      {(expanded || (open && message)) && (
        <div className="mt-1 rounded-lg border border-foreground/15 bg-surface p-1">
          {expanded && (
            <ul id={`${id}-list`} role="listbox" aria-label={t("suggestions")}>
              {items.map((item, i) => (
                <li key={key(item)} role="presentation" className={`flex items-center rounded-md ${i === current ? "bg-foreground/10" : "hover:bg-foreground/5"}`}>
                  <div
                    id={`${id}-${i}`}
                    role="option"
                    aria-selected={i === current}
                    // Keep focus in the input while choosing with the mouse.
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(item)}
                    className="min-w-0 flex-1 cursor-pointer truncate px-2 py-1"
                  >
                    {item.kind === "connect" ? (
                      t("searchContacts")
                    ) : item.kind === "remembered" ? (
                      item.suggestion.email
                    ) : (
                      <>
                        {item.contact.name && <span className="block truncate"><Rich text={item.contact.name} /></span>}
                        <span className={item.contact.name ? "block truncate text-xs opacity-70" : ""}>{item.contact.email}</span>
                      </>
                    )}
                  </div>
                  {item.kind === "remembered" && (
                    <button
                      type="button"
                      aria-label={t("removeFrom", { email: item.suggestion.email })}
                      data-tooltip={t("forget")}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => remove(item.suggestion)}
                      className="px-2 py-1 opacity-50 hover:opacity-100"
                    >
                      ✕
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {message && <p role="status" data-testid="suggestions-message" className="px-2 py-1 opacity-70">{message}</p>}
        </div>
      )}
    </div>
  );
}
