"use client";

import { useTranslations } from "next-intl";
import { useId, useRef } from "react";
import { EMOJI_GROUPS } from "@/lib/emoji";
import { openMojiUrl } from "@/lib/openmoji";
import { iconButton } from "./buttons";

/** A button that opens the drawn emoji and puts the chosen one in `input`, at the cursor. Without `onChange` the field is uncontrolled. */
export function EmojiPicker({ input, onChange }: { input: React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>; onChange?: (value: string) => void }) {
  const t = useTranslations("emoji");
  const id = useId();
  const picker = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  function insert(emoji: string) {
    const el = input.current!;
    const [from, to] = [el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length];
    if (onChange) onChange(el.value.slice(0, from) + emoji + el.value.slice(to));
    else el.setRangeText(emoji, from, to, "end");
    picker.current?.hidePopover();
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(from + emoji.length, from + emoji.length);
    });
  }

  function place() {
    const el = picker.current!;
    const at = opener.current!.getBoundingClientRect();
    const [w, h] = [el.offsetWidth, el.offsetHeight];
    el.style.left = `${Math.max(8, Math.min(at.right - w, window.innerWidth - w - 8))}px`;
    el.style.top = `${at.top - h - 6 >= 8 ? at.top - h - 6 : Math.min(at.bottom + 6, window.innerHeight - h - 8)}px`;
  }

  return (
    <>
      <button ref={opener} type="button" popoverTarget={id} className={iconButton} aria-label={t("add")} data-tooltip={t("tip")}>
        <span aria-hidden className="ink" style={{ "--ink": `url(${openMojiUrl("1F642")})` } as React.CSSProperties} />
      </button>
      <div
        ref={picker}
        id={id}
        popover="auto"
        role="group"
        aria-label={t("label")}
        onToggle={(e) => {
          if (e.newState === "open") {
            place();
            picker.current?.querySelector("button")?.focus();
          }
          // Escape can land before focus has moved into the picker, and then the browser leaves it on the button.
          else if (document.activeElement === opener.current || document.activeElement === document.body) input.current?.focus();
        }}
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          e.preventDefault();
          e.stopPropagation();
          picker.current?.hidePopover();
          input.current?.focus();
        }}
        className="fixed inset-auto m-0 max-h-[min(20rem,60dvh)] grid-cols-6 gap-0.5 overflow-y-auto overscroll-contain rounded-xl border border-foreground/15 bg-surface p-2 text-foreground shadow-lg [&:popover-open]:grid"
      >
        {(Object.entries(EMOJI_GROUPS) as [keyof typeof EMOJI_GROUPS, readonly (readonly [string, string])[]][]).map(([group, emojis]) => (
          <div key={group} role="group" aria-label={t(group)} className="col-span-6 grid grid-cols-6 gap-0.5">
            <p className="note-muted col-span-6 px-2 pt-2 text-xs">{t(group)}</p>
            {emojis.map(([char, code]) => (
              <button key={code} type="button" aria-label={char} className={iconButton} onClick={() => insert(char)}>
                <span aria-hidden className="ink" style={{ "--ink": `url(${openMojiUrl(code)})` } as React.CSSProperties} />
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
