export function LeaveGlyph({ className = "size-5" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      <g transform="translate(0 1.8)">
      <path d="M9 5h20v35H9z" fill="#2a2540" stroke="#2a2540" strokeWidth="7" strokeLinejoin="round" opacity="0.035"/>
      <path d="M9 5h20v35H9z" fill="#2a2540" stroke="#2a2540" strokeWidth="4.5" strokeLinejoin="round" opacity="0.05"/>
      <path d="M9 5h20v35H9z" fill="#2a2540" stroke="#2a2540" strokeWidth="2" strokeLinejoin="round" opacity="0.07"/>
      <path d="M9 5h20v35H9z" fill="#2a2540" stroke="#2a2540" strokeWidth="0" strokeLinejoin="round" opacity="0.1"/>
      </g>
      <path d="M9 5h20v35H9z" fill="#fff1d6" stroke="#262420" strokeWidth="2.6" strokeLinejoin="round"/>
      <path d="M9 5l12.5 5v34.5L9 40z" fill="#f7a45c" stroke="#262420" strokeWidth="2.6" strokeLinejoin="round"/>
      <circle cx="17.8" cy="27.5" r="1.7" fill="#262420"/>
      <path d="M27 23.5h16M37 16.800l6.5 6.700-6.5 6.700" fill="none" stroke="#262420" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}
