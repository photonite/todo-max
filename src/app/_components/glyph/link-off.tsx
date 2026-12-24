export function LinkOffGlyph({ className = "size-5" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      <g transform="translate(24 24) rotate(-45) scale(.84) translate(-24 -24)">
      <g transform="translate(-1.3 1.3)" opacity="0.14">
      <rect x="-2" y="17" width="20" height="14" rx="7" fill="none" stroke="#2a2540" strokeWidth="11.5"/>
      </g>
      <g transform="translate(-1.3 1.3)" opacity="0.14">
      <rect x="30" y="17" width="20" height="14" rx="7" fill="none" stroke="#2a2540" strokeWidth="11.5"/>
      </g>
      <rect x="-2" y="17" width="20" height="14" rx="7" fill="none" stroke="#262420" strokeWidth="9.6"/>
      <rect x="-2" y="17" width="20" height="14" rx="7" fill="none" stroke="#ff8f88" strokeWidth="4.6"/>
      <rect x="30" y="17" width="20" height="14" rx="7" fill="none" stroke="#262420" strokeWidth="9.6"/>
      <rect x="30" y="17" width="20" height="14" rx="7" fill="none" stroke="#ff8f88" strokeWidth="4.6"/>
      <path d="M24 14V7M24 34v7" fill="none" stroke="#262420" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round"/>
      </g>
    </svg>
  );
}
