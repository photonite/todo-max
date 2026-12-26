/** A yellow note taped on: stick it to the board. */
export function StickGlyph({ className = "size-10" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      <g transform="rotate(-3 24 24)">
      <rect x="6" y="8.2" width="35" height="35.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="7" opacity="0.035"/>
      <rect x="6" y="8.2" width="35" height="35.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="4.5" opacity="0.05"/>
      <rect x="6" y="8.2" width="35" height="35.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="2" opacity="0.07"/>
      <rect x="6" y="8.2" width="35" height="35.5" rx="4" fill="#2a2540" stroke="#2a2540" strokeWidth="0" opacity="0.1"/>
      <rect x="5" y="6" width="37" height="37" rx="4" fill="#fbe59a"/>
      <path d="M12.5 27.6c6-.7 13.5-.2 21-.8M12.6 34.8c4-.5 8-.2 12.5-.6" fill="none" stroke="#262420" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      </g>
      <g transform="rotate(-5 24 6)">
      <path d="M15 2.6H33L32 4.9 33 7.2 32 9.5H15L16 7.2 15 4.9Z" fill="#2a2540" opacity="0.12" transform="translate(0.3 0.7)"/>
      <path d="M15 2.6H33L32 4.9 33 7.2 32 9.5H15L16 7.2 15 4.9Z" fill="#a9cfe8" fillOpacity="0.85"/>
      </g>
    </svg>
  );
}
