"use client";

import { useTranslations } from "next-intl";
import { FramePicker } from "./frame";
import { COLORS, PAPERS, SIZES, type Color, type Frame, type Paper, type Size } from "@/lib/todos/notes";

/**
 * The look choices of a note on a white panel: color and size on one row, then paper, then frames.
 * One panel for a new note's form and for an existing note; `onColor` and `onPaper` are left out where only the owner may change them.
 */
export function LookPanel({
  color,
  paper,
  size,
  frame,
  disabled,
  onColor,
  onPaper,
  onSize,
  onFrame,
}: {
  color: Color;
  paper: Paper;
  size: Size | null;
  frame: Frame | null;
  disabled?: boolean;
  onColor?: (color: Color) => void;
  onPaper?: (paper: Paper) => void;
  onSize: (size: Size | null) => void;
  onFrame: (frame: Frame | null) => void;
}) {
  const look = useTranslations("look");
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-2">
        {onColor && (
          <>
          <div role="group" aria-label={look("color")} className="flex">
            {COLORS.map((col) => (
              <button key={col} type="button" aria-label={look(`colors.${col}`)} aria-pressed={col === color} data-tooltip={look(`colors.${col}`)} onClick={() => onColor?.(col)} disabled={disabled} className="group grid size-8 place-items-center rounded-full sm:size-9">
                <span aria-hidden data-color={col} className={`block size-6 rounded-full border border-black/25 bg-[var(--note)] motion-safe:transition-transform group-hover:scale-110 ${col === color ? "ring-2 ring-[#262420] ring-offset-1" : ""}`} />
              </button>
            ))}
          </div>
          <span aria-hidden className="h-5 w-px bg-black/15" />
          </>
        )}
        <div role="group" aria-label={look("size")} className="flex">
          {([SIZES[0], null, SIZES[1]] as const).map((z) => (
            <button key={z ?? "normal"} type="button" aria-label={look(z ?? "normal")} aria-pressed={z === size} data-tooltip={look(z ?? "normal")} onClick={() => onSize(z)} disabled={disabled} className="grid size-8 place-items-center rounded-md sm:size-9">
              <span aria-hidden className={`grid size-7 place-items-center rounded-[4px] ${z === size ? "ring-2 ring-[#262420]" : ""}`}>
                <span data-color={color} className={`block bg-[var(--note)] shadow-[0_0_0_1px_rgb(0_0_0/0.3)] ${z === "small" ? "h-2.5 w-3.5" : z === "large" ? "h-[18px] w-6" : "h-3.5 w-[18px]"}`} />
              </span>
            </button>
          ))}
        </div>
      </div>
      {onPaper && (
      <div role="group" aria-label={look("paper")} className="grid grid-cols-8 max-sm:flex max-sm:overflow-x-auto max-sm:overscroll-x-contain max-sm:[scrollbar-width:none] max-sm:[&>button]:w-11 max-sm:[&>button]:shrink-0 border-t border-black/10 pt-1.5">
        {PAPERS.map((p) => (
          <button key={p} type="button" aria-label={look(`papers.${p}`)} aria-pressed={p === paper} data-tooltip={look(`papers.${p}`)} onClick={() => onPaper?.(p)} disabled={disabled} className="group grid h-9 place-items-center rounded-md">
            <span aria-hidden data-color={color} data-paper={p} className={`block size-7 rounded-[4px] border border-black/25 bg-[var(--note)] motion-safe:transition-transform group-hover:scale-110 ${p === paper ? "ring-2 ring-[#262420] ring-offset-1" : ""}`} />
          </button>
        ))}
      </div>
      )}
      <FramePicker compact value={frame} color={color} disabled={disabled} onPick={onFrame} className="border-t border-black/10 pt-1.5" />
    </>
  );
}
