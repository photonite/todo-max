/** A pinned yellow note with a green one in front, and a plus: stick it and write another. */
export function AnotherGlyph({ className = "size-10" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      <g transform="translate(.5 .3) scale(.94)">
      <g transform="rotate(-5 24 24)">
      <rect x="5" y="7.2" width="25" height="25.5" rx="3.5" fill="#2a2540" stroke="#2a2540" strokeWidth="7" opacity="0.035"/>
      <rect x="5" y="7.2" width="25" height="25.5" rx="3.5" fill="#2a2540" stroke="#2a2540" strokeWidth="4.5" opacity="0.05"/>
      <rect x="5" y="7.2" width="25" height="25.5" rx="3.5" fill="#2a2540" stroke="#2a2540" strokeWidth="2" opacity="0.07"/>
      <rect x="5" y="7.2" width="25" height="25.5" rx="3.5" fill="#2a2540" stroke="#2a2540" strokeWidth="0" opacity="0.1"/>
      <rect x="4" y="5" width="27" height="27" rx="3.5" fill="#f7d970"/>
      </g>
      <path d="M10.28 16.82 16.72 13.14" fill="none" stroke="#2a2540" strokeOpacity="0.2" strokeWidth="3.22" strokeLinecap="round"/>
      <path d="M9.82 16.82 13.5 9" fill="none" stroke="#6b7080" strokeWidth="1.656" strokeLinecap="round"/>
      <circle cx="13.5" cy="9" r="4.6" fill="#e5534b"/>
      <circle cx="12.028" cy="7.528" r="1.242" fill="#ffffff" fillOpacity="0.7"/>
      <g transform="rotate(3 24 24)">
      <rect x="15" y="16.2" width="28" height="28.5" rx="3.5" fill="#2a2540" stroke="#2a2540" strokeWidth="7" opacity="0.035"/>
      <rect x="15" y="16.2" width="28" height="28.5" rx="3.5" fill="#2a2540" stroke="#2a2540" strokeWidth="4.5" opacity="0.05"/>
      <rect x="15" y="16.2" width="28" height="28.5" rx="3.5" fill="#2a2540" stroke="#2a2540" strokeWidth="2" opacity="0.07"/>
      <rect x="15" y="16.2" width="28" height="28.5" rx="3.5" fill="#2a2540" stroke="#2a2540" strokeWidth="0" opacity="0.1"/>
      <rect x="14" y="14" width="30" height="30" rx="3.5" fill="#c9ebc3"/>
      <path d="M29.2 21.6c-.3 5 .3 10 .1 15M21.7 29.5c5 .2 10-.6 15-.3" fill="none" stroke="#262420" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round"/>
      </g>
      </g>
    </svg>
  );
}
