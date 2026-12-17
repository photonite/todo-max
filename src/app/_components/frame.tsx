import { FRAMES, type Color, type Frame } from "@/lib/todos/notes";

/** The viewer's frame around a note. Drawn outside the content, and never in the way of a click. */
export function FrameMark({ frame }: { frame: Frame | null }) {
  if (!frame) return null;
  return (
    <>
      <span aria-hidden data-testid="frame" data-frame={frame} className="frame" />
      <span className="sr-only">Framed: {frame}</span>
    </>
  );
}

const labels: Partial<Record<Frame, string>> = { washi: "washi tape", corners: "photo corners", seal: "wax seal", coffee: "coffee stain" };

/** The row of frames to choose from, each drawn on a little note. */
export function FramePicker({ value, color, disabled, onPick, className = "" }: { value: Frame | null; color: Color; disabled?: boolean; onPick: (frame: Frame | null) => void; className?: string }) {
  return (
    <div role="group" aria-label="Frame" className={`flex max-w-[22rem] flex-wrap ${className}`}>
      {[null, ...FRAMES].map((f) => {
        const label = f ? (labels[f] ?? f) : "no frame";
        return (
          <button key={label} type="button" className="flex size-11 rounded-full motion-safe:transition hover:scale-110 active:scale-95 disabled:opacity-50" disabled={disabled} aria-label={label} aria-pressed={f === value} data-tooltip={label} onClick={() => onPick(f)}>
            <span aria-hidden className={`relative m-auto flex size-10 items-center justify-center rounded-lg ${f === value ? "bg-foreground/10 ring-2 ring-foreground" : ""}`}>
              <span data-color={color} className="relative block size-[22px] bg-[var(--note)] shadow-[0_0_0_1px_rgb(0_0_0/0.12)]">
                {f && <span data-frame={f} className="frame frame-sample" />}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
