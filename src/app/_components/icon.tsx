const codes = {
  "🗒️": "1F5D2", "✍️": "270D", "📌": "1F4CC", "✏️": "270F", "🎯": "1F3AF", "✅": "2705", "✖️": "2716", "🗑️": "1F5D1",
  "👋": "1F44B", "⏳": "23F3", "🚫": "1F6AB", "🤝": "1F91D", "📅": "1F4C5", "⚠️": "26A0", "☑️": "2611", "🔕": "1F515",
  "📝": "1F4DD", "📎": "1F4CE", "✨": "2728", "🔄": "1F504", "✉️": "2709", "🔗": "1F517", "➕": "2795", "💬": "1F4AC", "📊": "1F4CA", "📽️": "1F4FD", "📁": "1F4C1",
};

export type IconName = keyof typeof codes;

/** One of the app's own icons, in the same hand-drawn emoji as the text. Decorative: label what it sits in. */
export function Icon({ e, className = "" }: { e: IconName; className?: string }) {
  return (
    <span aria-hidden className={`ink ink-icon ${className}`} style={{ "--ink": `url(/emoji/${codes[e]}.svg)`, "--ink-dark": `url(/emoji/dark/${codes[e]}.svg)` } as React.CSSProperties}>
      <span className="opacity-0">{e}</span>
    </span>
  );
}
