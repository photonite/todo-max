/** A note with two sliders, in the logo's colours: manage this board's settings, look and people. */
export function ManageGlyph({ className = "size-5" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      <g transform="rotate(-3 24 24)">
      <rect x="6" y="7.2" width="36" height="36.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="7" opacity="0.035"/>
      <rect x="6" y="7.2" width="36" height="36.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="4.5" opacity="0.05"/>
      <rect x="6" y="7.2" width="36" height="36.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="2" opacity="0.07"/>
      <rect x="6" y="7.2" width="36" height="36.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="0" opacity="0.1"/>
      <rect x="5" y="5" width="38" height="38" rx="4" fill="#fbe59a"/>
      <path d="M13 17.5c7.3-.4 14.7 0 22-.3M13 30.5c7.3.3 14.7-.3 22 0" fill="none" stroke="#262420" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="29" cy="17.3" r="4.6" fill="#e5534b" stroke="#262420" strokeWidth="2.6"/>
      <circle cx="19" cy="30.6" r="4.6" fill="#3f9be0" stroke="#262420" strokeWidth="2.6"/>
      </g>
    </svg>
  );
}
