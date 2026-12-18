import { useTranslations } from "next-intl";
import { frameKind, type Color, type Frame } from "@/lib/todos/notes";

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

// The frames, told apart by how they are made: drawn around the note, stuck on its corner, or taped to it.
const groups: { name: "groupBorders" | "groupStickers" | "groupPlans" | "groupTapes"; frames: (Frame | null)[] }[] = [
  { name: "groupBorders", frames: [null, "marker", "dashed", "double", "corners", "stitched", "stamp", "rainbow", "polaroid"] },
  { name: "groupStickers", frames: ["stars", "flowers", "glitter", "heart", "fire", "seal", "ribbon", "moon", "sun", "butterfly", "sunflower"] },
  { name: "groupPlans", frames: ["vacation", "flight", "trip", "wedding", "sport", "shopping", "gift", "birthday", "party", "school", "work"] },
  { name: "groupTapes", frames: ["tape", "washi", "paperclip", "pushpin", "binder"] },
];

/** The frames to choose from, in groups, each drawn on a little note. */
export function FramePicker({ value, color, disabled, onPick, className = "" }: { value: Frame | null; color: Color; disabled?: boolean; onPick: (frame: Frame | null) => void; className?: string }) {
  const look = useTranslations("look");
  return (
    <div role="group" aria-label={look("frame")} className={`flex max-w-[22rem] flex-col ${className}`}>
      {groups.map((g) => (
        <div key={g.name} role="group" aria-label={look(g.name)} className="flex flex-wrap not-first:mt-1">
          {g.frames.map((f) => {
            const label = f ? look(`frames.${f}`) : look("noFrame");
            return (
              <button key={label} type="button" className="flex size-10 rounded-full motion-safe:transition hover:scale-110 active:scale-95 disabled:opacity-50" disabled={disabled} aria-label={label} aria-pressed={f === value} data-tooltip={label} onClick={() => onPick(f)}>
                <span aria-hidden className={`relative m-auto flex size-9 items-center justify-center rounded-lg ${f === value ? "ring-2 ring-foreground" : ""}`}>
                  <span data-color={color} className="relative block size-[24px] bg-[var(--note)] shadow-[0_0_0_1px_rgb(0_0_0/0.12)]">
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
