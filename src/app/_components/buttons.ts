const base = "inline-flex min-h-9 items-center justify-center gap-1.5 font-hand text-lg motion-safe:transition active:translate-y-0 disabled:pointer-events-none disabled:opacity-40";

/** The one thing a form is for: handwritten, with an outline that looks drawn around it. */
export const primary = `${base} rounded-[255px_15px_225px_15px/15px_225px_15px_255px] border-2 border-current/75 px-4 hover:-rotate-1 hover:bg-foreground/[0.07]`;
/** Everything else you can press next to it. */
export const secondary = `${base} rounded-full px-3 hover:bg-foreground/[0.08]`;
