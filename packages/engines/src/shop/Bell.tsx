/** The bell of a shop: a golden half of a Zero on a dark foot, with a small button on top. */
export const Bell = () => (
  <svg viewBox="0 0 100 100" aria-hidden>
    <ellipse cx="50" cy="86" rx="44" ry="10" fill="#47249e" opacity="0.25" />
    <g className="shop-bell-button">
      <rect x="45" y="10" width="10" height="16" rx="4" fill="#c9620f" />
      <rect x="38" y="5" width="24" height="12" rx="6" fill="#ff6b6b" />
      <rect x="38" y="11" width="24" height="6" rx="3" fill="#e0455a" />
      <rect x="42" y="6.500" width="9" height="3.500" rx="1.750" fill="#fff" opacity="0.8" />
    </g>
    <path d="M13 72A37 49 0 0 1 87 72Z" fill="#f08c1a" />
    <path d="M13 71A37 48 0 0 1 82 57Q78 72 58 72H13Z" fill="#fbbf24" />
    <path d="M18 66A32 41 0 0 1 60 27Q34 40 32 70H18Z" fill="#ffe08a" />
    <ellipse cx="35" cy="42" rx="5" ry="11" fill="#fff" opacity="0.85" transform="rotate(28 35 42)" />
    <rect x="6" y="69" width="88" height="17" rx="8.500" fill="#47249e" />
    <rect x="6" y="67" width="88" height="14" rx="7" fill="#8b5cf6" />
    <rect x="13" y="69" width="30" height="4" rx="2" fill="#fff" opacity="0.55" />
  </svg>
);
