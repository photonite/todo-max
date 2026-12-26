import { Rich } from "@/app/_components/ui/rich";

/** One board in a list of boards to put cards on: its paper color, its name, and what pressing it does, after them. */
export function BoardChoice({ color, name, end, className = "", ...button }: Omit<React.ComponentPropsWithoutRef<"button">, "type" | "children"> & { color: string; name: string; end?: React.ReactNode }) {
  return (
    <button type="button" {...button} className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-start hover:bg-foreground/[0.06] disabled:opacity-60 ${className}`}>
      <span aria-hidden data-color={color} className="block size-4 shrink-0 rounded-[3px] border border-current/30 bg-[var(--note)]" />
      <span dir="auto" className="min-w-0 flex-1 truncate"><Rich text={name} /></span>
      {end}
    </button>
  );
}
