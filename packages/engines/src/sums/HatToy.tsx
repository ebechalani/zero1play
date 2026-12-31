// The hat of a magician. It stands on its head, and its edge is drawn twice: what flies in disappears between both halves.
const Defs = () => (
  <defs>
    <linearGradient id="sm-hat-body" x1="0" y1="0" x2="1" y2="0.1">
      <stop offset="0" stopColor="#6a7bdc" />
      <stop offset="0.3" stopColor="#3d4aa6" />
      <stop offset="1" stopColor="#1e2a5a" />
    </linearGradient>
    <linearGradient id="sm-hat-edge" x1="0" y1="0" x2="1" y2="0.2">
      <stop offset="0" stopColor="#8f9df0" />
      <stop offset="0.4" stopColor="#4a58ba" />
      <stop offset="1" stopColor="#27327c" />
    </linearGradient>
    <linearGradient id="sm-hat-band" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#ffb3a9" />
      <stop offset="0.4" stopColor="#ff6b6b" />
      <stop offset="1" stopColor="#c93a56" />
    </linearGradient>
    <radialGradient id="sm-hat-inside" cx="0.5" cy="0.2" r="0.9">
      <stop offset="0" stopColor="#47249e" />
      <stop offset="1" stopColor="#170d45" />
    </radialGradient>
  </defs>
);

/** The far half of the edge, and the dark inside. */
export const HatBehind = () => (
  <svg viewBox="0 0 300 250" aria-hidden className="sm-hat-half">
    <Defs />
    <ellipse cx="150" cy="58" rx="146" ry="42" fill="url(#sm-hat-edge)" />
    <ellipse cx="150" cy="58" rx="108" ry="27" fill="url(#sm-hat-inside)" />
  </svg>
);

const NEAR = 'M4 58a146 42 0 0 0 292 0h-38a108 27 0 0 1-216 0Z';

export const HatBefore = () => (
  <svg viewBox="0 0 300 250" aria-hidden className="sm-hat-half">
    <path d="M44 66c8 58 12 104 16 150 2 32 178 32 180 0 4-46 8-92 16-150a108 27 0 0 1-212 0Z" fill="url(#sm-hat-body)" />
    <path d="M47.5 100c30 26 175 26 205 0l-4 44c-32 26-165 26-197 0Z" fill="url(#sm-hat-band)" />
    <circle cx="150" cy="143" r="17" fill="#c9620f" />
    <circle cx="150" cy="140" r="17" fill="#fbbf24" />
    <circle cx="150" cy="140" r="8" fill="#c93a56" />
    <ellipse cx="143" cy="129" rx="5" ry="2.5" transform="rotate(-28 143 129)" fill="#fff" opacity="0.85" />
    <path d="M70 170c2 20 3 32 5 42" stroke="#fff" strokeOpacity="0.35" strokeWidth="9" strokeLinecap="round" fill="none" />
    <path d={NEAR} transform="translate(0 7)" fill="#1b2464" />
    <path d={NEAR} fill="url(#sm-hat-edge)" />
    <path d="M20 74c14 9 30 14 48 17" stroke="#fff" strokeOpacity="0.55" strokeWidth="6" strokeLinecap="round" fill="none" />
  </svg>
);

/** What lies in the hat when nobody chose pictures: a yellow star, and a blue one with a hole like a Zero. */
export const Star = ({ isBlue = false }: { isBlue?: boolean }) => (
  <svg viewBox="0 0 100 100" aria-hidden>
    <defs>
      <radialGradient id={isBlue ? 'sm-star-blue' : 'sm-star-yellow'} cx="0.36" cy="0.28" r="0.8">
        <stop offset="0" stopColor={isBlue ? '#b6d0ff' : '#ffeeb0'} />
        <stop offset="0.45" stopColor={isBlue ? '#4f86f7' : '#fbbf24'} />
        <stop offset="1" stopColor={isBlue ? '#1b46b8' : '#e07a16'} />
      </radialGradient>
    </defs>
    <path d="M50 14 60 37 85 39.5 66 56 72 81 50 68 28 81 34 56 15 39.5 40 37Z" transform="translate(0 5)" fill={isBlue ? '#1e2f86' : '#c9620f'} stroke={isBlue ? '#1e2f86' : '#c9620f'} strokeWidth="16" strokeLinejoin="round" />
    <path d="M50 14 60 37 85 39.5 66 56 72 81 50 68 28 81 34 56 15 39.5 40 37Z" fill={`url(#${isBlue ? 'sm-star-blue' : 'sm-star-yellow'})`} stroke={`url(#${isBlue ? 'sm-star-blue' : 'sm-star-yellow'})`} strokeWidth="16" strokeLinejoin="round" />
    {isBlue && <circle cx="50" cy="52" r="10" fill="#dfeaff" />}
    <ellipse cx="42" cy="28" rx="7" ry="4" transform="rotate(-34 42 28)" fill="#fff" opacity="0.85" />
  </svg>
);
