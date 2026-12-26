"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { clipName, SURFACES, TINTS, type Board } from "../../../lib/todos/boards";
import { COLORS } from "../../../lib/todos/notes";
import { iconButton } from "@/app/_components/ui/buttons";
import { BrushGlyph } from "@/app/_components/ui/glyphs";
import { inlineField } from "@/app/_components/ui/form-field-styles";
import { EmojiPicker } from "@/app/_components/card/emoji-picker";
import { Picker } from "@/app/_components/ui/picker";

/** The pickers for a board's paper color, surface pattern and surface color, on labels, shared by adding and editing. */
function StyleFields({ color, surface, tint, onColor, onSurface, onTint }: {
  color: Board["color"]; surface: Board["surface"]; tint: Board["tint"];
  onColor: (c: Board["color"]) => void; onSurface: (s: Board["surface"]) => void; onTint: (t: Board["tint"]) => void;
}) {
  const t = useTranslations("boards");
  const names = useTranslations("look");
  return (
    <div className="flex flex-col gap-1.5">
      <div role="group" aria-label={t("color")} className="flex">
        {COLORS.map((col) => (
          <button key={col} type="button" aria-label={names(`colors.${col}`)} aria-pressed={col === color} data-tooltip={names(`colors.${col}`)} onClick={() => onColor(col)} className="group grid size-9 place-items-center rounded-full">
            <span aria-hidden data-color={col} className={`block size-6 rounded-[50%_45%_55%_48%] border border-black/30 bg-[var(--note)] motion-safe:transition-transform group-hover:scale-110 ${col === color ? "ring-2 ring-[#262420] ring-offset-1" : ""}`} />
          </button>
        ))}
      </div>
      <div role="group" aria-label={t("surface")} className="grid grid-cols-7 border-t border-black/10 pt-1">
        {SURFACES.map((sf) => (
          <button key={sf} type="button" aria-label={t(`surfaces.${sf}`)} aria-pressed={sf === surface} data-tooltip={t(`surfaces.${sf}`)} data-testid={`surface-${sf}`} onClick={() => onSurface(sf)} className="group grid size-9 place-items-center rounded-md">
            <span aria-hidden data-surface={sf} data-tint="natural" className={`surface-swatch block size-7 rounded-md border border-black/30 motion-safe:transition-transform group-hover:scale-110 ${sf === surface ? "ring-2 ring-[#262420] ring-offset-1" : ""}`} />
          </button>
        ))}
      </div>
      <div role="group" aria-label={t("tint")} className="grid grid-cols-8 border-t border-black/10 pt-1">
        {TINTS.map((ti) => (
          <button key={ti} type="button" aria-label={t(`tints.${ti}`)} aria-pressed={ti === tint} data-tooltip={t(`tints.${ti}`)} data-testid={`tint-${ti}`} onClick={() => onTint(ti)} className="group grid size-8 place-items-center rounded-full">
            <span aria-hidden data-surface={surface} data-tint={ti} className={`surface-swatch block size-6 rounded-full border border-black/30 motion-safe:transition-transform group-hover:scale-110 ${ti === tint ? "ring-2 ring-[#262420] ring-offset-1" : ""}`} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** A shared popover for the look of a board, keeping each form's style state and save behavior. */
export function BoardStyleControl({ color, surface, tint, onColor, onSurface, onTint }: {
  color: Board["color"]; surface: Board["surface"]; tint: Board["tint"];
  onColor: (c: Board["color"]) => void; onSurface: (s: Board["surface"]) => void; onTint: (t: Board["tint"]) => void;
}) {
  const t = useTranslations("look");
  const id = useId();
  return (
    <>
      <button type="button" aria-label={t("style")} popoverTarget={id} data-tooltip={t("style")} data-testid="board-style-toggle" className={`${iconButton} aria-expanded:bg-foreground/12 aria-expanded:ring-2 aria-expanded:ring-current/30`}>
        <BrushGlyph />
      </button>
      <Picker id={id} data-testid="board-style-panel" className="style-menu max-h-[85dvh] min-w-[19rem] overflow-y-auto rounded-xl bg-white p-2 text-[#262420] shadow-xl ring-1 ring-black/10 [color-scheme:light]">
        <div className="flex flex-col gap-1.5">
          <StyleFields color={color} surface={surface} tint={tint} onColor={onColor} onSurface={onSurface} onTint={onTint} />
        </div>
      </Picker>
    </>
  );
}

export function BoardNameInput({ input, value, onChange, label, placeholder, onBlur, onKeyDown, autoFocus = false, dataAutofocus = false }: {
  input: React.RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  onBlur?: () => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  autoFocus?: boolean;
  dataAutofocus?: boolean;
}) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-1">
      <input
        ref={input}
        value={value}
        onChange={(e) => onChange(clipName(e.target.value))}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={label}
        data-testid="board-name-input"
        data-autofocus={dataAutofocus ? true : undefined}
        dir="auto"
        className={`${inlineField} min-w-0 flex-1 font-hand text-2xl`}
        autoFocus={autoFocus}
      />
      <EmojiPicker input={input} onChange={(value) => onChange(clipName(value))} />
    </span>
  );
}

/** What a board looks like in its form: a few notes with a checkbox and lines of text, but no title and no buttons. */
export function PreviewNotes({ colors = [] }: { colors?: string[] }) {
  const shown = [...colors, "yellow", "pink", "blue"].slice(0, 3);
  return shown.map((c, i) => (
    <span key={i} data-color={c} className="mini-note">
      <i className="mini-box" />
      <i className="mini-line" />
      <i className="mini-line mini-short" />
    </span>
  ));
}
