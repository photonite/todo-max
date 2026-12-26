"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EmojiPicker } from "./emoji-picker";

type Look = React.CSSProperties;
type Opened = { look: Look; caret: number | null };

/** Where in `host`'s text a click landed, so the caret can start there. */
function caretAt(host: HTMLElement, x: number, y: number): number | null {
  let node: Node | null = null;
  let offset = 0;
  if (document.caretPositionFromPoint) {
    const at = document.caretPositionFromPoint(x, y);
    if (at) { node = at.offsetNode; offset = at.offset; }
  } else if (document.caretRangeFromPoint) {
    const at = document.caretRangeFromPoint(x, y);
    if (at) { node = at.startContainer; offset = at.startOffset; }
  }
  if (!node || !host.contains(node)) return null;
  const range = document.createRange();
  range.setStart(host, 0);
  range.setEnd(node, offset);
  return range.toString().length;
}

/**
 * A piece of a note's text that is edited where it is. Selecting it makes it a field that looks exactly like the text it
 * replaces, with the caret where it was selected. Leaving it (or Enter, for a single line) hands the new text to `onCommit`,
 * and Escape puts back what it held. Text nobody can edit is just shown.
 */
export function InlineText({ value, editable, multiline = false, label, placeholder, startEditing = false, typed, onCommit, onEditing, className, children }: {
  value: string;
  editable: boolean;
  multiline?: boolean;
  label: string;
  placeholder?: string;
  /** Opens already editing, with `typed` in the field: a save that failed gives the text back this way. */
  startEditing?: boolean;
  typed?: string;
  /** Called with the text as typed, only when it differs from `value`. */
  onCommit: (text: string) => void;
  /** Tells the screen whether something is half typed, so leaving can ask first. */
  onEditing?: (editing: boolean) => void;
  className: string;
  children: React.ReactNode;
}) {
  const [opened, setOpened] = useState<Opened | null>(startEditing ? { look: {}, caret: null } : null);
  const cancelled = useRef(false);
  // Whether the screen has been told this field is being typed in: it is for a field that opens by itself too, and ends with the field.
  const counted = useRef(false);
  const tell = useRef(onEditing);
  useLayoutEffect(() => { tell.current = onEditing; });
  const count = useCallback((on: boolean) => {
    if (counted.current === on) return;
    counted.current = on;
    tell.current?.(on);
  }, []);
  useEffect(() => { if (opened) count(true); });
  useEffect(() => () => count(false), [count]);
  const host = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  // As tall as its text, so the lines are the ones the shown text had.
  function fit() {
    const el = field.current;
    if (!el) return;
    el.style.height = "0";
    el.style.height = `${el.scrollHeight}px`;
  }
  useLayoutEffect(() => {
    const el = field.current;
    if (!el || !opened) return;
    fit();
    el.focus({ preventScroll: true });
    const at = Math.min(opened.caret ?? el.value.length, el.value.length);
    el.setSelectionRange(at, at);
  }, [opened]);

  if (!editable) return <>{children}</>;

  function open(x: number | null, y: number | null) {
    cancelled.current = false;
    const shown = host.current?.firstElementChild ?? host.current;
    const style = shown ? getComputedStyle(shown) : null;
    const look: Look = style ? {
      fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight, fontStyle: style.fontStyle,
      lineHeight: style.lineHeight, letterSpacing: style.letterSpacing, textAlign: style.textAlign as Look["textAlign"],
      textDecorationLine: style.textDecorationLine, padding: style.padding, color: style.color,
    } : {};
    const caret = host.current && x !== null && y !== null && value ? caretAt(host.current, x, y) : 0;
    setOpened({ look, caret });
    count(true);
  }
  function finish(text: string) {
    setOpened(null);
    count(false);
    const next = multiline ? text : text.replace(/\s*\n\s*/g, " ");
    if (!cancelled.current && next !== value) onCommit(next);
  }

  if (!opened) {
    return (
      <div
        ref={host} role="button" tabIndex={0}
        onClick={(e) => open(e.clientX, e.clientY)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(null, null); } }}
        // The gutter is the emoji button's room while editing, kept here too so the lines are the same in both.
        className="block w-full cursor-text pe-9 text-start"
      >
        {children || <span className={`${className} note-muted opacity-60`}>{placeholder}</span>}
      </div>
    );
  }
  return (
    // Focus moving to the emoji button or its panel is still editing; only leaving the field's own surroundings ends it.
    <div className="relative pe-9" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) finish(field.current?.value ?? ""); }}>
      <textarea
        ref={field}
        dir="auto"
        rows={1}
        aria-label={label}
        placeholder={placeholder}
        defaultValue={typed ?? value}
        // The look of the text it replaces: no border, background or ring, and the same lines.
        style={opened.look}
        className="m-0 block w-full min-w-0 resize-none appearance-none overflow-hidden whitespace-pre-wrap break-words border-0 bg-transparent outline-none placeholder:opacity-60"
        onInput={fit}
        onKeyDown={(e) => {
          if (e.key === "Escape") { cancelled.current = true; e.currentTarget.blur(); }
          if (e.key === "Enter" && !multiline && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); }
        }}
      />
      {/* On the last line, in the gutter after the text, so it covers nothing. Pressing it must not take the focus from the field. */}
      <div className="absolute bottom-0 end-0 [&>button]:!size-9" onMouseDown={(e) => e.preventDefault()}>
        <EmojiPicker input={field} onChange={(next) => { if (field.current) { field.current.value = next; fit(); } }} />
      </div>
    </div>
  );
}
