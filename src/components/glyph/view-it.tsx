/** A lilac note with a corner arrow: stick it and open its screen. */
export function OpenGlyph({ className = "size-10" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      <g transform="rotate(3 24 24)">
      <rect x="6" y="7.2" width="36" height="36.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="7" opacity="0.035"/>
      <rect x="6" y="7.2" width="36" height="36.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="4.5" opacity="0.05"/>
      <rect x="6" y="7.2" width="36" height="36.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="2" opacity="0.07"/>
      <rect x="6" y="7.2" width="36" height="36.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="0" opacity="0.1"/>
      <rect x="5" y="5" width="38" height="38" rx="4" fill="#ddd3f6"/>
      <path d="M24.8 13.3c3.3.2 6.5-.2 9.9.1.2 3.2-.2 6.4 0 9.6M34.3 13.8C27.5 20 20.5 27.3 13.7 34.2M13.3 24.8c.2 3.3-.2 6.5.1 9.8 3.2.2 6.4-.2 9.7.1" fill="none" stroke="#262420" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"/>
      </g>
    </svg>
  );
}
