// What the plane flies over. Every round another land, from the morning until the night.
// A drawing is 200 wide and 100 high, and its right edge continues at its left one.

export const LANDS = ['meadow', 'sea', 'mountains', 'town'] as const;
export type Land = (typeof LANDS)[number];

/** Every level sets off somewhere else. */
export const landOf = (round: number, difficulty: number): Land => LANDS[(round + difficulty - 1) % LANDS.length];

interface Spot {
  x: number;
  y: number;
  size?: number;
}
const at = ({ x, y, size = 1 }: Spot) => `translate(${x} ${y}) scale(${size})`;

const Tree = (spot: Spot) => (
  <g transform={at(spot)}>
    <rect x="-0.8" y="-4" width="1.6" height="5" rx="0.8" className="fl-trunk" />
    <circle cy="-6" r="3.4" className="fl-leaves" />
    <circle cx="-1.1" cy="-7.2" r="1.3" fill="#fff" opacity="0.35" />
  </g>
);

const Meadow = () => (
  <>
    <path className="fl-hill-far" d="M0 92C18 80 34 82 50 89s34 6 50-3 34-8 52 1 34 7 48 5v10H0Z" />
    <path className="fl-hill" d="M0 95c22-9 40-6 60-1s40 3 62-3 50-4 78 4v6H0Z" />
    <Tree x={20} y={93} />
    <Tree x={27} y={92} size={0.7} />
    <Tree x={106} y={94} size={0.85} />
    <Tree x={142} y={92} size={1.05} />
    <Tree x={149} y={92} size={0.65} />
    <Tree x={186} y={94} size={0.8} />
  </>
);

const Boat = ({ sail, ...spot }: Spot & { sail: string }) => (
  <g transform={at(spot)}>
    <rect x="-0.4" y="-12" width="0.8" height="11" rx="0.4" fill="#a8693f" />
    <path d="M0.8-11.5c4 2 6 5 6.5 8.5H.8Z" fill="#fffaf0" />
    <path d="M-.8-10c-3 2-4.6 4.3-5 7h5Z" fill={sail} />
    <path d="M-7.5-2h15c.8 0 1.2.6.9 1.3C7.6 1.2 6 2.3 3.8 2.3h-7.6C-6 2.3-7.6 1.2-8.4-.7-8.7-1.4-8.3-2-7.5-2Z" fill="#ff6b6b" />
    <path d="M-6.5-1.2H2" stroke="#fff" strokeOpacity="0.55" strokeWidth="0.8" strokeLinecap="round" />
  </g>
);

const waves = (y: number) => `M0 ${y}${'q5-2.2 10 0t10 0'.repeat(10)}V101H0Z`;

const Sea = () => (
  <>
    <path className="fl-sea-far" d={waves(83)} />
    {/* A small island with a palm */}
    <path d="M22 86c2-4.5 8-6.5 13-6.5S46 81.5 48 86Z" fill="#ffd99a" />
    <path d="M34 81c.4-4 .2-7 1.7-11" stroke="#a8693f" strokeWidth="1.7" strokeLinecap="round" fill="none" />
    <path d="M36 70c-3-2.5-6.5-2-8 .8 3-.6 5.4-.4 8-.8Zm0 0c-1-3.5-4-5-7-3.8 3 .8 4.8 2 7 3.8Zm0 0c3-2.5 6.5-2 8 .8-3-.6-5.4-.4-8-.8Zm0 0c1-3.5 4-5 7-3.8-3 .8-4.8 2-7 3.8Z" className="fl-leaves" strokeWidth="1.2" />
    <Boat x={92} y={86} size={0.85} sail="#fbbf24" />
    {/* A lighthouse on its rock */}
    <path d="M150 64h7l1.6 21h-10.2Z" fill="#fffaf0" />
    <path d="M149.5 69.5h8l.4 4.5h-8.8ZM148.8 78.5h9.4l.3 4.5h-10Z" fill="#ff6b6b" />
    <rect x="150.8" y="59" width="5.4" height="5" rx="1" fill="#ffe08a" />
    <path d="M149.8 59.5c.5-3 2-4.5 3.7-4.5s3.2 1.5 3.7 4.5Z" fill="#d93d58" />
    <path d="M142 88c1-4 4-5 6.5-4.6 2-1.8 6.5-1.8 8.5-.2 3.5-.8 7 1 8 4.8Z" fill="#8593c4" />
    <path className="fl-sea" d={waves(90)} />
    <Boat x={122} y={94} size={0.6} sail="#5cc45a" />
    {/* A whale looks out of the water. */}
    <path d="M178 80c-1.8-1.7-3.5-1.5-4.4 0M178 80c1.8-1.7 3.5-1.5 4.4 0M178 80v3.5" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.9" />
    <path d="M167 94c0-6 5-9 11-9 7 0 10 4 12 4 1 0 .6-3 2.8-4 .8 3 3.4 3 5 3.2-.6 3-3 4.2-5 5.8Z" fill="#3f6fd8" />
    <path d="M170.5 91c1.5-2.7 4-4 7-4" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" fill="none" />
    <circle cx="173" cy="91.5" r="0.9" fill="#1e2a5a" />
  </>
);

const Pine = (spot: Spot) => (
  <g transform={at(spot)}>
    <rect x="-0.8" y="-3" width="1.6" height="4" rx="0.8" className="fl-trunk" />
    <path d="M0-13c.8 0 4.6 5.5 4.6 6.5 0 .6-1 .7-1 .7S6-3 6-2.2C6-1 3-.8 0-.8S-6-1-6-2.2c0-.8 2.4-3.6 2.4-3.6s-1-.1-1-.7c0-1 3.8-6.5 4.6-6.5Z" className="fl-leaves" />
    <path d="M-.8-11c-1 1.5-1.8 2.7-2.3 3.7" stroke="#fff" strokeOpacity="0.4" strokeWidth="1" strokeLinecap="round" />
  </g>
);

const PEAKS = [{ x: 30, y: 66, size: 1.1 }, { x: 78, y: 72, size: 0.85 }, { x: 122, y: 62, size: 1.25 }, { x: 168, y: 71, size: 0.9 }];

const Mountains = () => (
  <>
    {PEAKS.map((spot) => (
      <g key={spot.x} transform={at(spot)}>
        <path className="fl-peak" d="M-34 32C-20 24-8 2-3.5-1.5c2-1.5 5-1.5 7 0C8 2 20 24 34 32Z" />
        <path className="fl-peak-shade" d="M1.5-2.5c.8.2 1.5.5 2 1C8 2 20 24 34 32H8C10 22 5 10 1.5-2.5Z" />
        <path d="M-10.5 6.5C-7.5 2.5-5-.5-3.5-1.5c2-1.5 5-1.5 7 0C5-.3 7.5 3 10 7 7.5 6 6 9.5 3.5 8.5 1 7.5 0 11-2.5 9.5-5 8-7 10-10.5 6.5Z" fill="#fff" opacity="0.93" />
      </g>
    ))}
    <path className="fl-hill" d="M0 94c20-6 38-5 58 0s44 2 64-3 52-3 78 3v7H0Z" />
    <Pine x={12} y={94} size={0.9} />
    <Pine x={53} y={95} size={0.75} />
    <Pine x={62} y={96} />
    <Pine x={104} y={95} size={0.8} />
    <Pine x={150} y={93} size={1.05} />
    <Pine x={160} y={94} size={0.7} />
  </>
);

/** Left edge, width, height, wall, roof. */
const HOUSES: [number, number, number, string, string][] = [
  [8, 11, 15, '#7c6fd0', '#ff8f86'],
  [20, 9, 23, '#5f7ad8', '#fbbf24'],
  [30, 12, 12, '#a06fc4', '#5fd0c2'],
  [66, 10, 19, '#6a86e0', '#ff8f86'],
  [77, 12, 13, '#8c78dc', '#fbbf24'],
  [112, 12, 14, '#5f7ad8', '#5fd0c2'],
  [125, 9, 25, '#8c6ccf', '#ff8f86'],
  [135, 11, 17, '#6a86e0', '#fbbf24'],
  [172, 11, 20, '#7c6fd0', '#5fd0c2'],
  [184, 10, 12, '#a06fc4', '#ff8f86'],
];

const Town = () => (
  <>
    <path className="fl-hill-far" d="M0 90C18 80 34 82 50 87s34 6 50-3 34-6 52 1 34 7 48 5v11H0Z" />
    {HOUSES.map(([x, width, height, wall, roof]) => (
      <g key={x}>
        <rect x={x} y={95 - height} width={width} height={height + 5} rx="1.5" fill={wall} />
        <rect x={x + 0.7} y={95 - height} width="1.8" height={height} rx="0.9" fill="#fff" opacity="0.22" />
        <path d={`M${x - 1} ${95.6 - height}l${width / 2 - 0.6}-5.4q1.6-1 3.2 0l${width / 2 - 0.6} 5.4q.3 1.2-1 1.2h${-(width + 1.2)}q-1.3 0-1.8-1.2Z`} fill={roof} />
        {Array.from({ length: Math.floor((height - 4) / 4.5) * 2 }, (_, i) => (
          <rect key={i} x={x + width * (i % 2 ? 0.58 : 0.2)} y={99 - height + Math.floor(i / 2) * 4.5} width={width * 0.24} height="2.5" rx="0.7" fill="#ffe27a" opacity={(x + i * 3) % 5 ? 1 : 0.35} />
        ))}
      </g>
    ))}
    <path className="fl-hill" d="M0 96c22-5 40-4 60 0s40 2 62-2 50-2 78 2v5H0Z" />
    <Tree x={52} y={95} size={0.9} />
    <Tree x={100} y={95} />
    <Tree x={156} y={94} size={0.85} />
  </>
);

const GROUND = { meadow: Meadow, sea: Sea, mountains: Mountains, town: Town };

export function Ground({ land }: { land: Land }) {
  const Drawing = GROUND[land];
  return <Drawing />;
}
