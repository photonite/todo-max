// Every button in the app is one of these. Swatches, checkboxes and menu rows are the exceptions.
// Prefer an icon to words (see glyphs.tsx): the meaning goes in an aria-label and a tooltip. Words stay for what needs them, such as a warning or a name.

const press = "shrink-0 items-center justify-center motion-safe:transition active:scale-95 disabled:pointer-events-none disabled:opacity-40";

// The hover circle is 32px on every icon button. It is drawn inside the button, so the area you can press can be larger.
const icon = `relative isolate flex rounded-full ${press} hover:-rotate-6 hover:scale-110 before:absolute before:-z-10 before:rounded-full before:transition-colors hover:before:bg-foreground/10`;
/** An icon or emoji on its own. */
export const iconButton = `${icon} size-11 text-xl before:inset-1.5`;
/** The same, inside something compact: a comment, a list row. */
export const smallIconButton = `${icon} size-9 text-sm before:inset-0.5`;

const text = `inline-flex min-h-10 gap-1.5 font-hand text-base ${press}`;
const drawn = "rounded-[255px_15px_225px_15px/15px_225px_15px_255px] px-4 hover:-rotate-1 hover:bg-foreground/[0.07]";
/** The one thing a form is for: handwritten, with an outline that looks drawn around it. */
export const primary = `${text} ${drawn} border-2 border-current/75`;
/** Anything else with a label: the same, in a lighter pencil. */
export const secondary = `${text} ${drawn} border border-current/35`;
/** A label that shouldn't compete for attention: Done, Show older. */
export const quiet = `${text} rounded-full px-3 hover:bg-foreground/[0.08]`;
