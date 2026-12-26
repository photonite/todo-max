/** A yellow note with a red pushpin: stick it to the board. */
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
      <path d="M21.45 20.55 30.55 15.35" fill="none" stroke="#2a2540" strokeOpacity="0.2" strokeWidth="4.55" strokeLinecap="round"/>
      <path d="M20.8 20.55 26 9.5" fill="none" stroke="#6b7080" strokeWidth="2.34" strokeLinecap="round"/>
      <circle cx="26" cy="9.5" r="6.5" fill="#e5534b"/>
      <circle cx="23.92" cy="7.42" r="1.755" fill="#ffffff" fillOpacity="0.7"/>
    </svg>
  );
}
