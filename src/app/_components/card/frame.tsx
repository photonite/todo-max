import { useTranslations } from "next-intl";
import { frameKind, type Color, type Frame, type Paper, type Size } from "../../../lib/todos/notes";

/** The viewer's frame around a note. Drawn outside the content, and never in the way of a click. */
export function FrameMark({ frame, compact }: { frame: Frame | null; compact?: boolean }) {
  const look = useTranslations("look");
  if (!frame) return null;
  return (
    <>
      <span aria-hidden data-testid="frame" data-frame={frame} data-kind={frameKind(frame)} className={compact ? "frame frame-compact" : "frame"} />
      <span className="sr-only">{look("framed", { frame: look(`frames.${frame}`) })}</span>
    </>
  );
}

/** The look chosen for a new note, as a little sticky note: its color and paper, its size, and its frame drawn on it. */
export function LookNote({ color, paper, size, frame }: { color: Color; paper: Paper; size: Size | null; frame: Frame | null }) {
  return (
    <span aria-hidden className={`relative m-auto block -rotate-3 ${size === "small" ? "h-4 w-5" : size === "large" ? "h-7 w-8" : "h-[22px] w-[26px]"}`}>
      <span data-color={color} data-paper={paper} className="absolute inset-0 rounded-[2px] bg-[var(--note)] shadow-[1px_2px_0_rgb(0_0_0/0.25),0_0_0_1px_rgb(0_0_0/0.12)]" />
      {frame && <span data-frame={frame} data-kind={frameKind(frame)} className="frame frame-sample frame-preview" />}
    </span>
  );
}

// The frames, told apart by how they are made: drawn around the note, stuck on its corner, or taped to it.
export const frameGroups: { name: "groupBorders" | "groupStickers" | "groupPlans" | "groupMeaning" | "groupEveryday" | "groupOutAndAbout" | "groupFun" | "groupSeasons" | "groupTapes"; frames: (Frame | null)[] }[] = [
  { name: "groupBorders", frames: [null, "marker", "dashed", "double", "corners", "stitched", "stamp", "rainbow", "polaroid"] },
  { name: "groupStickers", frames: ["stars", "flowers", "glitter", "heart", "fire", "seal", "ribbon", "moon", "sun", "butterfly", "sunflower"] },
  { name: "groupPlans", frames: ["vacation", "flight", "trip", "wedding", "sport", "shopping", "gift", "birthday", "party", "school", "work"] },
  { name: "groupMeaning", frames: ["urgent", "idea", "done", "deadline"] },
  { name: "groupEveryday", frames: ["home", "cleaning", "plant", "key", "paw", "cat", "piggy", "health", "gym", "coffee", "pizza"] },
  { name: "groupOutAndAbout", frames: ["calendar", "call", "mail", "place", "car", "shopping-cart", "book"] },
  { name: "groupFun", frames: ["movie", "music", "camera", "trophy", "rocket"] },
  { name: "groupSeasons", frames: ["christmas", "snow", "rain", "rainbow-sticker"] },
  { name: "groupTapes", frames: ["tape", "washi", "paperclip", "pushpin", "binder"] },
];

/** The frames to choose from, in groups, each drawn on a little note. */
export function FramePicker({ value, color, disabled, compact, onPick, className = "" }: { value: Frame | null; color: Color; disabled?: boolean; compact?: boolean; onPick: (frame: Frame | null) => void; className?: string }) {
  const look = useTranslations("look");
  return (
    <div role="group" aria-label={look("frame")} className={`flex flex-col ${compact ? "" : "max-w-[22rem]"} ${className}`}>
      {/* Compact, every frame is in one grid of rows of eight, so a phone never scrolls sideways. */}
      {(compact ? [{ name: "groupAll" as const, frames: frameGroups.flatMap((g) => g.frames) }] : frameGroups).map((g) => (
        <div key={g.name} {...(g.name !== "groupAll" && { role: "group", "aria-label": look(g.name) })} className={compact ? "grid grid-cols-8" : "flex flex-wrap not-first:mt-1"}>
          {g.frames.map((f) => {
            const label = f ? look(`frames.${f}`) : look("noFrame");
            return (
              <button key={label} type="button" className={`rounded-full motion-safe:transition hover:scale-110 active:scale-95 disabled:opacity-50 ${compact ? "grid h-9 place-items-center" : "flex size-10"}`} disabled={disabled} aria-label={label} aria-pressed={f === value} data-tooltip={label} onClick={() => onPick(f)}>
                <span aria-hidden className={`relative m-auto flex items-center justify-center rounded-lg ${compact ? "size-7" : "size-9"} ${f === value ? "ring-2 ring-foreground" : ""}`}>
                  <span data-color={color} className={`relative block bg-[var(--note)] shadow-[0_0_0_1px_rgb(0_0_0/0.12)] ${compact ? "size-[18px]" : "size-[24px]"}`}>
                    {f && <span data-frame={f} data-kind={frameKind(f)} className="frame frame-sample" />}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
