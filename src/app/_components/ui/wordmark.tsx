import { APP_NAME } from "../../../lib/brand";

/** The mark: a smiling yellow note, pinned, with two notes behind it. The same drawing as the site icon. */
/** The app's mark. With `morph` its smile can be a plus sign instead: `plus` says which of the two is shown, and they turn into each other. */
export function Mark({ className, morph = false, plus = false }: { className: string; morph?: boolean; plus?: boolean }) {
  return (
    <svg aria-hidden viewBox="4 3 56 56" className={`${className} ${morph ? "mark-morph" : ""}`} data-plus={morph ? String(plus) : undefined}>
      <rect x="16" y="14" width="38" height="38" rx="1.5" fill="#f47a95" transform="rotate(14 35 33)" />
      <rect x="14" y="12" width="38" height="38" rx="1.5" fill="#4ec0ea" transform="rotate(5 33 31)" />
      <g transform="rotate(-4 28 34)">
        <path d="M8 14H48V44L38 54H8Z" fill="#fcd34f" />
        <path d="M8 14H48V23H8Z" fill="#f6b04a" />
        <path d="M48 44C42 44 38 47.500 38 54Z" fill="#f9a35f" />
        <path d="M16 35Q28 48 40 35" fill="none" stroke="#1e2a44" strokeWidth="3" strokeLinecap="round" className="mark-smile" />
        {morph && <path d="M28 28V42" fill="none" stroke="#1e2a44" strokeWidth="3" strokeLinecap="round" className="mark-bar" />}
      </g>
      <g transform="rotate(20 33 10)">
        <path d="M33 13L33 20" stroke="#8d949e" strokeWidth="1.800" strokeLinecap="round" />
        <circle cx="33" cy="9" r="4.500" fill="#e5484d" />
        <rect x="30" y="11" width="6" height="3.500" rx="1" fill="#c93036" />
        <circle cx="31.300" cy="7.300" r="1.400" fill="#ffffff" fillOpacity=".6" />
      </g>
    </svg>
  );
}

/** The mark beside the product name. */
export function Wordmark({ size = "md", tagline }: { size?: "md" | "lg"; tagline?: string }) {
  const big = size === "lg";
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-2">
        <Mark className={big ? "size-12" : "size-9"} />
        <h1 className={`font-hand font-bold ${big ? "text-5xl" : "text-4xl"}`}>{APP_NAME}</h1>
      </div>
      {tagline && <p className={big ? "text-lg" : "text-sm"}>{tagline}</p>}
    </div>
  );
}
