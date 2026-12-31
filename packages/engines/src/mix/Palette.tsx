/** Where the paint lies, as shares of the palette. */
export const WELL = { x: 0.2, y: 0.09, width: 0.66, height: 0.79 };

/** A white palette with a hollow for the paint and a hole for the thumb. It stretches with the stage. */
export const Palette = () => (
  <svg viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden>
    <defs>
      <linearGradient id="mix-dish" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#fff" />
        <stop offset="0.55" stopColor="#F4F7FF" />
        <stop offset="1" stopColor="#CFDAF6" />
      </linearGradient>
      <linearGradient id="mix-well" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor="#C3CFEF" />
        <stop offset="0.35" stopColor="#E9EEFC" />
        <stop offset="1" stopColor="#fff" />
      </linearGradient>
    </defs>
    <path d="M150 12C236 6 296 44 296 104C296 164 236 200 150 200C64 200 4 170 4 116C4 58 66 18 150 12Z" fill="#1E2A5A" opacity="0.16" />
    <path d="M150 6C236 0 296 38 296 96C296 154 236 193 150 193C64 193 4 163 4 108C4 50 66 12 150 6Z" fill="#9FAFDD" />
    <path d="M150 3C236 -3 296 34 296 90C296 148 236 185 150 185C64 185 4 156 4 102C4 46 66 9 150 3Z" fill="url(#mix-dish)" />
    <ellipse cx="33" cy="112" rx="17" ry="20" fill="#8A9BD0" />
    <ellipse cx="34" cy="115" rx="15" ry="17" fill="#B4C3EA" />
    <ellipse cx="159" cy="97" rx="102" ry="81" fill="url(#mix-well)" />
    <path d="M22 72C36 42 72 22 112 16" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
  </svg>
);

export const SpongeToy = () => (
  <svg viewBox="0 0 100 100" aria-hidden>
    <ellipse cx="53" cy="82" rx="40" ry="10" fill="#1E2A5A" opacity="0.2" />
    <rect x="10" y="50" width="82" height="32" rx="14" fill="#0E8F86" />
    <rect x="10" y="46" width="80" height="30" rx="14" fill="#2CCBB9" />
    <rect x="10" y="22" width="82" height="42" rx="17" fill="#F0A21C" />
    <rect x="10" y="20" width="78" height="38" rx="17" fill="#FFD75E" />
    <g fill="#EFA922"><circle cx="36" cy="36" r="5" /><circle cx="56" cy="30" r="3.500" /><circle cx="70" cy="42" r="5.500" /><circle cx="50" cy="47" r="3.500" /><circle cx="24" cy="46" r="3" /></g>
    <path d="M22 31Q26 26 36 26" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
    <g fill="#fff"><circle cx="84" cy="20" r="8" opacity="0.92" /><circle cx="94" cy="34" r="5" opacity="0.85" /><circle cx="73" cy="11" r="5" opacity="0.85" /></g>
    <g fill="#A8DCF8"><path d="M80 17a5 5 0 0 1 5-3" /></g>
  </svg>
);
