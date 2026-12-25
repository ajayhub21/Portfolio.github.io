/** The voyage's boat, small enough to sail along the menu. */
export const Sailboat = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
    <path d="M11 2.2v13.1H4.1C5.2 10 7.6 5.6 11 2.2Z" />
    <path d="M12.7 5.4c2.9 2.5 4.9 5.9 5.8 9.9h-5.8Z" opacity="0.6" />
    <path d="M2.6 17h18.8c-.7 2.6-2.5 4.2-4.9 4.2h-9C5.1 21.2 3.3 19.6 2.6 17Z" />
  </svg>
)
