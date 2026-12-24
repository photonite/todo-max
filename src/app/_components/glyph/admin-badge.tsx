/** The admin's badge: a knight's shield, a steel rim around a blue field. */
export function AdminBadge({ className = "size-5" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      <g transform="translate(0 1.8)">
      <path d="M24 5c5 3 10.2 4.5 16 4.9V22c0 10-6.4 17-16 20.8C14.4 39 8 32 8 22V9.9C13.8 9.5 19 8 24 5z" fill="#2a2540" stroke="#2a2540" strokeWidth="7" strokeLinejoin="round" opacity="0.035"/>
      <path d="M24 5c5 3 10.2 4.5 16 4.9V22c0 10-6.4 17-16 20.8C14.4 39 8 32 8 22V9.9C13.8 9.5 19 8 24 5z" fill="#2a2540" stroke="#2a2540" strokeWidth="4.5" strokeLinejoin="round" opacity="0.05"/>
      <path d="M24 5c5 3 10.2 4.5 16 4.9V22c0 10-6.4 17-16 20.8C14.4 39 8 32 8 22V9.9C13.8 9.5 19 8 24 5z" fill="#2a2540" stroke="#2a2540" strokeWidth="2" strokeLinejoin="round" opacity="0.07"/>
      <path d="M24 5c5 3 10.2 4.5 16 4.9V22c0 10-6.4 17-16 20.8C14.4 39 8 32 8 22V9.9C13.8 9.5 19 8 24 5z" fill="#2a2540" stroke="#2a2540" strokeWidth="0" strokeLinejoin="round" opacity="0.1"/>
      </g>
      <path d="M24 5c5 3 10.2 4.5 16 4.9V22c0 10-6.4 17-16 20.8C14.4 39 8 32 8 22V9.9C13.8 9.5 19 8 24 5z" fill="#c3cad4" stroke="#2f3947" strokeWidth="2.4" strokeLinejoin="round"/>
      <path d="M24 10c3.7 2 7.4 3.1 11.5 3.6V22c0 7.5-4.5 12.7-11.5 15.9C17 34.7 12.5 29.5 12.5 22v-8.4C16.6 13.1 20.3 12 24 10z" fill="#3f7fd6"/>
      <path d="M24 15.5l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z" fill="#ffffff"/>
    </svg>
  );
}
