import { openMojiUrl } from "@/lib/openmoji";

const codes = {
  "🗒️": "1F5D2", "✍️": "270D", "📌": "1F4CC", "✏️": "270F", "🎯": "1F3AF", "✅": "2705", "✖️": "2716", "🗑️": "1F5D1",
  "👋": "1F44B", "👀": "1F440", "⏳": "23F3", "🚫": "1F6AB", "🤝": "1F91D", "📅": "1F4C5", "⚠️": "26A0", "☑️": "2611", "🔕": "1F515",
  "📝": "1F4DD", "📎": "1F4CE", "✨": "2728", "🔄": "1F504", "✉️": "2709", "🔗": "1F517", "➕": "2795", "💬": "1F4AC", "📊": "1F4CA", "📽️": "1F4FD", "📁": "1F4C1", "🎨": "1F3A8", "👁️": "1F441", "🎉": "1F389", "👍": "1F44D", "👎": "1F44E", "📤": "1F4E4", "📥": "1F4E5", "📂": "1F4C2",
};

export type IconName = keyof typeof codes;

/** One of the app's own icons, in the same hand-drawn emoji as the text. Decorative: label what it sits in. */
export function Icon({ e, className = "" }: { e: IconName; className?: string }) {
  return (
    <span aria-hidden className={`ink ${className}`} style={{ "--ink": `url(${openMojiUrl(codes[e])})` } as React.CSSProperties}>
      <span className="opacity-0">{e}</span>
    </span>
  );
}

