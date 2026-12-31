import { useMemo } from 'react';
import type { Box } from './room.ts';

/** How big one tuft is beside the others. Each one is a little different, and always the same. */
const SIZES = [1, 1.28, 0.9, 1.16, 0.84, 1.24, 1.04];

/** Tufts of leaves along the edge of a box with round corners. Each of them touches the edge from inside. */
function tufts({ width, height }: Box, r: number) {
  const corner = Math.min(width, height) * 0.14 + r;
  const [across, down, quarter] = [width - 2 * corner, height - 2 * corner, (Math.PI * corner) / 2];
  const length = 2 * (across + down) + 4 * quarter;
  const count = Math.round(length / (r * 1.42));
  return Array.from({ length: count }, (_, i) => {
    const size = r * SIZES[i % SIZES.length]!;
    let far = (i / count) * length;
    // Once around, clockwise from the upper left: a side, then a quarter of a circle.
    for (const [side, x, y, angle] of [[across, corner, 0, 0], [down, width, corner, 90], [across, width - corner, height, 180], [down, 0, height - corner, 270]] as const) {
      const [dx, dy] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
      if (far <= side) return { x: x + dx * far - dy * size, y: y + dy * far + dx * size, r: size };
      far -= side;
      if (far <= quarter) {
        const turn = far / corner + ((angle - 90) * Math.PI) / 180;
        const [cx, cy] = [x + dx * side - dy * corner, y + dy * side + dx * corner];
        return { x: cx + Math.cos(turn) * (corner - size), y: cy + Math.sin(turn) * (corner - size), r: size };
      }
      far -= quarter;
    }
    return { x: corner, y: size, r: size };
  });
}

const LEAVES = [[0.09, 0.3, 20], [0.3, 0.42, 200], [0.52, 0.09, 40], [0.93, 0.36, 160], [0.72, 0.52, 10], [0.12, 0.72, 320], [0.44, 0.9, 190], [0.86, 0.8, 30], [0.62, 0.74, 250], [0.24, 0.93, 0]] as const;

/** The crown of a big tree. The people sit in it. */
export function Crown({ width, height, trunk, leaves }: Box & { trunk: number; leaves: number }) {
  const r = Math.max(13, leaves * 1.5);
  const shape = useMemo(() => tufts({ width, height }, r), [width, height, r]);
  const all = (grow: number) => (
    <>
      <rect x={r * 0.7} y={r * 0.7} width={Math.max(0, width - r * 1.4)} height={Math.max(0, height - r * 1.4)} rx={Math.min(width, height) * 0.14 + r * 0.6} />
      {shape.map(({ x, y, r }, i) => <circle key={i} cx={x} cy={y} r={Math.max(0, r + grow)} />)}
    </>
  );
  const middle = width / 2;
  const thick = Math.min(130, width * 0.17);
  return (
    <svg className="fam-crown" width={width} height={height + trunk} aria-hidden="true">
      <defs>
        <linearGradient id="fam-leaves" gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={width * 0.45} y2={height}>
          <stop offset="0" stopColor="#B4E583" />
          <stop offset=".45" stopColor="#7DCE66" />
          <stop offset="1" stopColor="#4DB262" />
        </linearGradient>
        <linearGradient id="fam-trunk" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#D79C66" />
          <stop offset=".4" stopColor="#B47342" />
          <stop offset="1" stopColor="#7F4A33" />
        </linearGradient>
      </defs>
      {trunk > 0 && (
        <path d={`M${middle - thick / 2} ${height - r}C${middle - thick * 0.42} ${height + trunk * 0.4} ${middle - thick * 0.6} ${height + trunk * 0.8} ${middle - thick * 0.85} ${height + trunk}H${middle + thick * 0.85}C${middle + thick * 0.6} ${height + trunk * 0.8} ${middle + thick * 0.42} ${height + trunk * 0.4} ${middle + thick / 2} ${height - r}Z`} fill="url(#fam-trunk)" />
      )}
      <g fill="#2B8653" transform={`translate(0 ${Math.max(3, r * 0.16)})`}>{all(0)}</g>
      <g fill="url(#fam-leaves)">{all(-1)}</g>
      {/* Leaves that catch the light, and a few in the shade. */}
      <g fill="#2B8653" opacity=".16">
        {LEAVES.map(([x, y, turn], i) => <path key={i} d="M0 0C5 -11 17 -13 25 -9C21 1 11 6 0 0Z" transform={`translate(${x * width} ${y * height}) rotate(${turn}) scale(${r / 22})`} />)}
      </g>
      <g fill="#D6F5A6" opacity=".5">
        {shape.map(({ x, y, r }, i) => (i % 3 === 0 && y < height * 0.6 ? <ellipse key={i} cx={x - r * 0.3} cy={y - r * 0.45} rx={r * 0.3} ry={r * 0.15} transform={`rotate(-28 ${x - r * 0.3} ${y - r * 0.45})`} /> : null))}
      </g>
    </svg>
  );
}
