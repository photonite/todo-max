export function LinkGlyph({ className = "size-5" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      <g transform="translate(24 24) rotate(-45) scale(.88) translate(-24 -24)">
      <g transform="translate(-1.3 1.3)" opacity="0.14">
      <rect x="0" y="17" width="28" height="14" rx="7" fill="none" stroke="#2a2540" strokeWidth="11.5"/>
      </g>
      <g transform="translate(-1.3 1.3)" opacity="0.14">
      <rect x="20" y="17" width="28" height="14" rx="7" fill="none" stroke="#2a2540" strokeWidth="11.5"/>
      </g>
      <rect x="0" y="17" width="28" height="14" rx="7" fill="none" stroke="#262420" strokeWidth="9.6"/>
      <rect x="0" y="17" width="28" height="14" rx="7" fill="none" stroke="#7db8ee" strokeWidth="4.6"/>
      <rect x="20" y="17" width="28" height="14" rx="7" fill="none" stroke="#262420" strokeWidth="9.6"/>
      <rect x="20" y="17" width="28" height="14" rx="7" fill="none" stroke="#ffd34d" strokeWidth="4.6"/>
      <path d="M14 17h7a7 7 0 0 1 7 7" fill="none" stroke="#262420" strokeWidth="9.6"/>
      <path d="M13.5 17h7.5a7 7 0 0 1 7 7.5" fill="none" stroke="#7db8ee" strokeWidth="4.6"/>
      </g>
    </svg>
  );
}
