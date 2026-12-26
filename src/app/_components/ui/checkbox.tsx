import * as PaperArt from "@/app/_components/art/paper";

/**
 * A hand-drawn square that gets a pen tick when checked. The native input stays underneath,
 * invisible but real, so clicks, the keyboard and screen readers work as usual.
 */
export function Checkbox({ size = 26, ...props }: { size?: number } & Omit<React.ComponentProps<"input">, "type" | "size" | "className">) {
  return (
    <span className="ink-check relative inline-block shrink-0" style={{ width: size, height: size }}>
      <input type="checkbox" {...props} className="absolute inset-0 m-0 cursor-pointer appearance-none rounded-md" />
      <PaperArt.Checkbox className="pointer-events-none absolute inset-0 size-full overflow-visible" />
    </span>
  );
}
