// The sign of every note, for everybody who does not tell the colours apart.
import type { ReactNode } from 'react';

const SIGNS = {
  circle: <circle cx="24" cy="24" r="16" />,
  triangle: <path d="M24 9.5 40 37H8Z" strokeWidth="7" />,
  star: <path d="m24 7.5 5 10.8 11.8 1.4-8.7 8.1 2.3 11.6L24 33.6l-10.4 5.8 2.3-11.6-8.7-8.1L19 18.3Z" strokeWidth="5" />,
  square: <rect x="9.5" y="9.5" width="29" height="29" rx="7" />,
  heart: <path d="M24 41C10 31.5 6 25.5 6 18.8 6 12.8 10.4 9 15 9c3.8 0 7 2.1 9 5.6C26 11.1 29.2 9 33 9c4.6 0 9 3.8 9 9.8 0 6.7-4 12.7-18 22.2Z" />,
  moon: <path d="M29.5 6.8A17.6 17.6 0 1 0 41.2 32.4 15.6 15.6 0 0 1 29.5 6.8Z" strokeWidth="3" />,
  flower: (
    <>
      {[0, 72, 144, 216, 288].map((turn) => (
        <circle key={turn} cx="24" cy="13.5" r="8.4" transform={`rotate(${turn} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="6" className="mk-sign-middle" />
    </>
  ),
  ring: <circle cx="24" cy="24" r="12.5" className="mk-sign-ring" />,
} satisfies Record<string, ReactNode>;

export type SignName = keyof typeof SIGNS;

export const NoteSign = ({ name }: { name: SignName }) => (
  <svg viewBox="0 0 48 48" className="mk-sign" aria-hidden="true">
    {SIGNS[name]}
  </svg>
);
