// A cloud of soft vinyl puffs. Its shape and its tint are only there for variety and mean nothing.
interface Puff {
  x: number;
  y: number;
  r: number;
}

const SHAPES: Puff[][] = [
  [{ x: 48, y: 66, r: 29 }, { x: 128, y: 66, r: 31 }, { x: 88, y: 46, r: 39 }],
  [{ x: 136, y: 72, r: 26 }, { x: 58, y: 56, r: 33 }, { x: 104, y: 50, r: 38 }],
  [{ x: 42, y: 74, r: 25 }, { x: 126, y: 58, r: 34 }, { x: 78, y: 50, r: 38 }],
];
export const TINTS = [
  { light: '#dfe7ff', deep: '#a5b5ee' },
  { light: '#ffe0ee', deep: '#f0a3c8' },
  { light: '#fff0c4', deep: '#f0bd62' },
  { light: '#d5f6ec', deep: '#7fcdba' },
];

const Body = ({ puffs, fill }: { puffs: Puff[]; fill?: string }) => (
  <g fill={fill}>
    <rect x="10" y="60" width="160" height="50" rx="25" />
    {puffs.map(({ x, y, r }) => <circle key={x} cx={x} cy={y} r={r} />)}
  </g>
);

export function CloudDrawing({ id, look }: { id: string; look: number }) {
  const puffs = SHAPES[look % SHAPES.length];
  const { light, deep } = TINTS[look % TINTS.length];
  return (
    <svg viewBox="0 0 180 120" aria-hidden="true" className="fl-cloud-drawing">
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="8" x2="0" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0.45" stopColor="#ffffff" />
          <stop offset="1" stopColor={light} />
        </linearGradient>
        <radialGradient id={`${id}-puff`} cx="0.36" cy="0.3" r="0.72">
          <stop offset="0.62" stopColor="#ffffff" />
          <stop offset="1" stopColor={light} />
        </radialGradient>
      </defs>
      <g transform="translate(0 7)"><Body puffs={puffs} fill={deep} /></g>
      <Body puffs={puffs} fill={`url(#${id}-body)`} />
      {puffs.map(({ x, y, r }) => <circle key={x} cx={x} cy={y} r={r} fill={`url(#${id}-puff)`} />)}
      {/* The front of the cloud, where the sign stands. */}
      <rect x="26" y="50" width="128" height="58" rx="29" fill={`url(#${id}-body)`} />
    </svg>
  );
}
