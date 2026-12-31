/** A pencil whose tip lies in the corner of its box, so that it can point at a place. */
export function Pencil() {
  return (
    <svg className="cs-pencil" viewBox="0 0 60 260" aria-hidden="true">
      <defs>
        <linearGradient id="cs-pencil-body">
          <stop offset="0" stopColor="#ffd65c" />
          <stop offset="0.34" stopColor="#fbbf24" />
          <stop offset="0.36" stopColor="#f7a81d" />
          <stop offset="0.68" stopColor="#f3981a" />
          <stop offset="0.7" stopColor="#dd7716" />
          <stop offset="1" stopColor="#c9620f" />
        </linearGradient>
        <linearGradient id="cs-pencil-wood">
          <stop offset="0" stopColor="#ffeccb" />
          <stop offset="0.6" stopColor="#f2c998" />
          <stop offset="1" stopColor="#cf9259" />
        </linearGradient>
        <linearGradient id="cs-pencil-metal">
          <stop offset="0" stopColor="#eef3ff" />
          <stop offset="0.5" stopColor="#b7c4e6" />
          <stop offset="1" stopColor="#7384bb" />
        </linearGradient>
        <linearGradient id="cs-pencil-rubber">
          <stop offset="0" stopColor="#ffc2ba" />
          <stop offset="0.55" stopColor="#ff7d7d" />
          <stop offset="1" stopColor="#d44a63" />
        </linearGradient>
      </defs>
      <path d="M30 0C33 10 50 52 54 66H6C10 52 27 10 30 0Z" fill="url(#cs-pencil-wood)" />
      <path d="M30 0C32 7 37 20 40 28 34 32 26 32 20 28 23 20 28 7 30 0Z" fill="#3b4160" />
      <path d="M6 62c5 6 11 6 16 0 5 7 11 7 16 0 5 6 11 6 16 0V214H6Z" fill="url(#cs-pencil-body)" />
      <path d="M13 74V206" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
      <path d="M4 210H56V230H4Z" fill="url(#cs-pencil-metal)" />
      <path d="M4 217H56" stroke="#7384bb" strokeWidth="2.5" />
      <path d="M6 230H54V244C54 253 46 258 30 258S6 253 6 244Z" fill="url(#cs-pencil-rubber)" />
    </svg>
  );
}
