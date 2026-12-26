/** A pink note with a cross: put the draft away. */
export function CancelGlyph({ className = "size-10" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      <g transform="rotate(-3 24 24)">
      <rect x="6" y="7.2" width="36" height="36.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="7" opacity="0.035"/>
      <rect x="6" y="7.2" width="36" height="36.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="4.5" opacity="0.05"/>
      <rect x="6" y="7.2" width="36" height="36.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="2" opacity="0.07"/>
      <rect x="6" y="7.2" width="36" height="36.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="0" opacity="0.1"/>
      <rect x="5" y="5" width="38" height="38" rx="4" fill="#f9cdcb"/>
      <path d="M15.6 15.8c5.5 5.9 11.2 11.2 17 16.7M32.7 15.5c-5.7 5.5-11.5 11.3-17.2 17" fill="none" stroke="#262420" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round"/>
      </g>
    </svg>
  );
}
