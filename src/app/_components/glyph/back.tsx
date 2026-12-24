/** An arrow back, turned round for a right-to-left language. */
export function BackGlyph({ className = "size-5" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={`${className} rtl:-scale-x-100`}>
      <g transform="translate(0 1.8)">
      <path d="M39 24.2c-9.7.2-19.3-.3-29 0M22 11.8c-4 4.2-8 8.2-12.2 12.4C14 28.3 18.2 32.3 22.4 36.2" fill="none" stroke="#2a2540" strokeWidth="16.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.035"/>
      <path d="M39 24.2c-9.7.2-19.3-.3-29 0M22 11.8c-4 4.2-8 8.2-12.2 12.4C14 28.3 18.2 32.3 22.4 36.2" fill="none" stroke="#2a2540" strokeWidth="14.3" strokeLinecap="round" strokeLinejoin="round" opacity="0.05"/>
      <path d="M39 24.2c-9.7.2-19.3-.3-29 0M22 11.8c-4 4.2-8 8.2-12.2 12.4C14 28.3 18.2 32.3 22.4 36.2" fill="none" stroke="#2a2540" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" opacity="0.1"/>
      </g>
      <path d="M39 24.2c-9.7.2-19.3-.3-29 0M22 11.8c-4 4.2-8 8.2-12.2 12.4C14 28.3 18.2 32.3 22.4 36.2" fill="none" stroke="#262420" strokeWidth="10.8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M39 24.2c-9.7.2-19.3-.3-29 0M22 11.8c-4 4.2-8 8.2-12.2 12.4C14 28.3 18.2 32.3 22.4 36.2" fill="none" stroke="#7db8ee" strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}
