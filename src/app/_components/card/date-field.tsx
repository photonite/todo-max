"use client";

import { quiet, smallIconButton } from "@/app/_components/ui/buttons";

const chip = `${quiet} max-sm:min-h-11`;
const arrow = `${smallIconButton} max-sm:!size-11 max-sm:before:!inset-1.5 !text-lg rtl:rotate-180`;

import { useId, useRef, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { dayTag } from "../../../lib/todos/activity";
import { isOverdue } from "../../../lib/todos/order";
import type { Status } from "../../../lib/todos/view";
import { intlTag } from "../../../i18n/translate";
import { Icon } from "@/app/_components/ui/icon";
import { Picker } from "@/app/_components/ui/picker";

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};


/** A due date written on the note: pick from a small calendar, or one of the usual answers. */
export function DateField({ name, initial, status, onChange }: { name: string; initial: string; /** Given for a card that can be late: an unfinished one past its date is marked, in words too. */ status?: Status | null; onChange?: (value: string) => void }) {
  const t = useTranslations("date");
  const due = useTranslations("due");
  const locale = useLocale();
  const tag = dayTag(locale);
  const plain = intlTag(locale);
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);

  // Under the button when there's room, above it when there isn't, and always on screen.
  function place() {
    const at = button.current?.getBoundingClientRect();
    const el = popup.current;
    if (!at || !el) return;
    const below = at.bottom + 6;
    const top = below + el.offsetHeight <= window.innerHeight - 8 ? below : at.top - el.offsetHeight - 6;
    el.style.top = `${Math.max(8, top)}px`;
    el.style.left = `${Math.max(8, Math.min(at.left, window.innerWidth - el.offsetWidth - 8))}px`;
  }
  const [month, setMonth] = useState(() => (initial ? parse(initial) : new Date()));

  function pick(date: string) {
    setValue(date);
    onChange?.(date);
    if (date) setMonth(parse(date));
    popup.current?.hidePopover();
  }
  const shift = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));

  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const blanks = (first.getDay() + 6) % 7; // weeks start on Monday
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const today = iso(new Date());
  // Only the browser knows the viewer's day, so the server renders it as not late.
  const viewerDay = useSyncExternalStore(() => () => {}, () => iso(new Date()), () => null);
  const late = !!value && !!viewerDay && status !== undefined && isOverdue(value, viewerDay, status);

  return (
    <div>
      <input type="hidden" name={name} value={value} />
      <button ref={button} type="button" popoverTarget={id} aria-expanded={open} aria-label={t("label")} className={`${chip} -ms-3 gap-2 ${late ? "text-danger" : ""}`}>
        <Icon e={late ? "⚠️" : "📅"} />
        <span data-testid={late ? "overdue" : undefined} className={`font-hand text-lg ${value ? "" : "opacity-60"} ${late ? "font-medium" : ""}`}>
          {late && due("overdue")}
          {value ? parse(value).toLocaleDateString(tag, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : t("add")}
        </span>
      </button>
      <Picker
        ref={popup}
        id={id}
        data-testid="calendar"
        onToggle={(e) => {
          setOpen(e.newState === "open");
          if (e.newState === "open") place();
        }}
        className="fixed inset-auto m-0 w-72 max-w-[calc(100vw-16px)] rounded-xl border border-foreground/20 bg-[var(--note,var(--surface))] p-3 text-inherit shadow-[3px_6px_16px_rgb(0_0_0/0.25)] max-sm:!top-auto max-sm:!bottom-0 max-sm:!start-0 max-sm:!w-full max-sm:!max-w-none max-sm:rounded-b-none max-sm:rounded-t-2xl max-sm:px-3 max-sm:pt-3 max-sm:pb-[max(1rem,env(safe-area-inset-bottom))] max-sm:backdrop:bg-black/35"
      >
          <div className="flex items-center justify-between">
            <button type="button" className={arrow} aria-label={t("prev")} data-tooltip={t("prev")} onClick={() => shift(-1)}>‹</button>
            <p className="font-hand text-xl" aria-live="polite">{month.toLocaleDateString(tag, { month: "long", year: "numeric" })}</p>
            <button type="button" className={arrow} aria-label={t("next")} data-tooltip={t("next")} onClick={() => shift(1)}>›</button>
          </div>
          <div className="grid grid-cols-7 justify-items-center text-sm">
            {Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(plain, { weekday: "narrow" }).format(new Date(2024, 0, 1 + i))).map((d, i) => (
              <span key={i} aria-hidden className="py-1 text-xs opacity-50">{d}</span>
            ))}
            {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
            {Array.from({ length: days }, (_, i) => {
              const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
              const key = iso(date);
              return (
                <button
                  key={key}
                  type="button"
                  aria-label={date.toLocaleDateString(tag, { day: "numeric", month: "long", year: "numeric" })}
                  aria-pressed={key === value}
                  onClick={() => pick(key)}
                  className={`flex size-9 max-sm:size-11 items-center justify-center rounded-[50%_45%_55%_48%] ${key === value ? "bg-foreground/85 text-[var(--note)]" : "hover:bg-foreground/10"} ${key === today && key !== value ? "border border-current/50" : ""}`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap justify-center border-t border-foreground/15 pt-2">
            <button type="button" className={chip} onClick={() => pick(today)}>{t("today")}</button>
            <button type="button" className={chip} onClick={() => pick(iso(addDays(1)))}>{t("tomorrow")}</button>
            <button type="button" className={chip} onClick={() => pick(iso(addDays(7)))}>{t("nextWeek")}</button>
            {value && <button type="button" className={`${chip} text-danger`} onClick={() => pick("")}>{t("clear")}</button>}
          </div>
      </Picker>
    </div>
  );
}
