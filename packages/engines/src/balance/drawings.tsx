// The small things on the board.

export function Flag({ big = false }: { big?: boolean }) {
  return (
    <svg viewBox="0 0 80 100" className="bl-flag-drawing" aria-hidden="true">
      <ellipse cx="20" cy="93" rx="15" ry="5.6" fill="#8E5A34" opacity="0.32" />
      <path d="M18 90V12" stroke="#C3CEEB" strokeWidth="8.5" strokeLinecap="round" />
      <path d="M16.4 88V14" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      <g className="bl-cloth">
        <path d="M20 14Q36 5 50 13T76 13V45Q62 54 48 46T20 48Z" className="bl-cloth-base" />
        <path d="M20 39Q36 32 50 39T76 37V45Q62 54 48 46T20 48Z" className="bl-cloth-shade" />
        <path d="M27 18Q37 12.6 46 16" fill="none" stroke="#fff" strokeWidth="4.6" strokeLinecap="round" opacity="0.8" />
        {big && <path d="M49 21.5l3.1 6 6.7 1-4.8 4.8 1 6.7-6-3.1-6 3.1 1-6.7-4.8-4.8 6.7-1z" fill="#fff" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" />}
      </g>
      <circle cx="18" cy="11" r="7.4" fill="#FBBF24" />
      <circle cx="15.8" cy="8.6" r="2.4" fill="#fff" opacity="0.85" />
    </svg>
  );
}

/** One shoe. It points up. */
export const Print = () => (
  <svg viewBox="0 0 24 40" aria-hidden="true">
    <path d="M12 1.6c6 0 9 5.4 8.6 11.4-.3 5-2 8-2.6 11.2H6C5.4 21 3.7 18 3.4 13 3 7 6 1.6 12 1.6Z" fill="currentColor" />
    <path d="M6 28.6h12c.6 6.4-1.8 9.8-6 9.8s-6.6-3.4-6-9.8Z" fill="currentColor" />
  </svg>
);

/** A tablet that rocks to both sides. */
export const Tablet = () => (
  <svg viewBox="0 0 48 48" className="bl-tablet" aria-hidden="true">
    <path d="M5.5 25A19 19 0 0 0 11.5 38M42.5 23A19 19 0 0 0 36.5 10" fill="none" stroke="currentColor" strokeWidth="4.4" strokeLinecap="round" />
    <g transform="rotate(-24 24 24)">
      <rect x="6" y="13.5" width="36" height="21" rx="5.4" fill="currentColor" />
      <rect x="10.4" y="17.4" width="27.2" height="13.2" rx="2.6" className="bl-tablet-glass" />
      <circle cx="24" cy="24" r="4.4" fill="#FF6B6B" />
    </g>
  </svg>
);
