import { useId } from 'react';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

type Walls = 'hedge' | 'reef' | 'blocks';
/** Floor, edge of the board, side of the edge, top of a wall, side of a wall, light on it. */
const PAINT: Record<Walls, [string, string, string, string, string, string]> = {
  hedge: ['#FCE7BC', '#8AD468', '#2E9E5B', '#45B45F', '#1C7A55', '#A5E680'],
  reef: ['#B9F1EA', '#45CBC2', '#0E8F86', '#F9688A', '#C23A78', '#FFC2CC'],
  blocks: ['#FBEBD3', '#F2C078', '#C98A4B', '#3B74F0', '#1B46B8', '#A9C5FF'],
};
/** Five places across and three down, 17 units each. */
const WALLS = 'M0 0H85V51H0ZM17 34V51M17 17H34M34 0V34M51 17V51M68 0V17M51 34H68';
const CORNERS = [[17, 34], [17, 17], [34, 17], [34, 34], [51, 17], [51, 34], [68, 17], [68, 34], [0, 0], [17, 0], [34, 0], [51, 0], [68, 0], [85, 0], [0, 17], [0, 34], [0, 51], [17, 51], [34, 51], [51, 51], [68, 51], [85, 51], [85, 34], [85, 17]];
const WAY = 'M8.5 42.5V25.5H25.5V42.5H42.5V8.5H59.5V25.5H76.5V17';

const ORDERS = [
  { x: 34, color: '#2CC3B2', side: '#0E8F86', sign: 'M4 3.5V0a3.8 3.8 0 0 0-3.8-3.8H-4M-1.4-6.4-4-3.8-1.4-1.2' },
  { x: 60, color: '#3B74F0', side: '#1B46B8', sign: 'M0 4.8V-4.6M-3.6-1.2 0-4.8 3.6-1.2' },
  { x: 86, color: '#FF9640', side: '#D45A35', sign: 'M-4 3.5V0a3.8 3.8 0 0 1 3.8-3.8H4M1.4-6.4 4-3.8 1.4-1.2' },
];

function Cover({ config }: CoverProps) {
  const id = useId();
  const { mode, walls } = config as { mode?: string; walls?: Walls | 'mixed' };
  const look: Walls = walls && walls !== 'mixed' ? walls : 'hedge';
  const [floor, edge, edgeSide, wall, wallSide, light] = PAINT[look];
  const isTurns = mode === 'turns';
  const goal = (
    <g transform="translate(76.5 7)">
      <circle r="8" fill="#FFE08A" opacity="0.9" />
      <path d="M0 -8.2 2.4 -2.9 8 -2.3 3.9 1.6 5 7.2 0 4.4 -5 7.2 -3.9 1.6 -8 -2.3 -2.4 -2.9Z" fill="#FBBF24" stroke="#FBBF24" strokeWidth="2" strokeLinejoin="round" />
      <path d="M-3.4 -3.4 -1.6 -6" stroke="#FFF6C9" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="-1.9" cy="0" r="0.9" fill="#1E2A5A" />
      <circle cx="1.9" cy="0" r="0.9" fill="#1E2A5A" />
    </g>
  );
  const zero = (
    <g>
      <ellipse cy="7.4" rx="5.4" ry="1.6" fill="#1E2A5A" opacity="0.28" />
      <ellipse rx="6" ry="7.4" fill={`url(#${id}zero)`} />
      <ellipse cx="0.2" cy="-0.2" rx="3.9" ry="5.2" fill="#18204C" />
      <circle cx="-1.5" cy="-1" r="1.05" fill="#BDF7F0" />
      <circle cx="1.7" cy="-1" r="1.05" fill="#BDF7F0" />
      <path d="M-1.2 1.6q1.3 1.3 2.6 0" fill="none" stroke="#BDF7F0" strokeWidth="0.8" strokeLinecap="round" />
      <path d="M-4.6 -2.6q0.7 -2.6 2.5 -3.5" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" opacity="0.8" />
    </g>
  );
  return (
    <Look y={isTurns ? 42 : 39} width={106}>
      <Scene>
        <defs>
          <linearGradient id={`${id}zero`} x1="0" y1="0" x2="0.5" y2="1">
            <stop offset="0" stopColor="#5C93FF" />
            <stop offset="0.6" stopColor="#2563EB" />
            <stop offset="1" stopColor="#2CC3B2" />
          </linearGradient>
          <radialGradient id={`${id}night`} gradientUnits="userSpaceOnUse" cx="25.5" cy="36" r="100">
            <stop offset="0" stopColor="#FFD86B" stopOpacity="0.16" />
            <stop offset="0.17" stopColor="#4A3A8A" stopOpacity="0.2" />
            <stop offset="0.27" stopColor="#141B58" stopOpacity="0.95" />
          </radialGradient>
        </defs>
        <g transform={`translate(17.5 ${isTurns ? 9 : 13})`}>
          <rect x="-7" y="-4" width="99" height="66" rx="9" fill="#1E2A5A" opacity="0.18" />
          <rect x="-7" y="-7" width="99" height="66" rx="9" fill={edgeSide} />
          <rect x="-7" y="-7" width="99" height="63" rx="9" fill={edge} />
          <path d="M-4.6 3V1.6A6.4 6.4 0 0 1 1.8 -4.8H58" fill="none" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" opacity="0.55" />
          <rect width="85" height="51" rx="2" fill={floor} />
          <path d={WAY} fill="none" stroke={look === 'blocks' ? '#7C4DDB' : '#FF6B6B'} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="0.1 4.9" opacity="0.75" />
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={WALLS} transform="translate(1.6 3.4)" stroke="#8A5A1E" strokeWidth="5.4" opacity="0.25" />
            <path d={WALLS} transform="translate(0 1.8)" stroke={wallSide} strokeWidth="5.4" />
            <path d={WALLS} stroke={wall} strokeWidth="5.4" />
            {look === 'blocks' ? null : <path d={WALLS} transform="translate(-0.7 -0.9)" stroke={light} strokeWidth="1.7" strokeDasharray="0.1 3.6" />}
          </g>
          {look === 'blocks' &&
            CORNERS.map(([x, y]) => (
              <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
                <circle cy="1.7" r="3.6" fill="#E07F18" />
                <circle r="3.6" fill="#FBBF24" />
                <circle cx="-1.2" cy="-1.3" r="0.9" fill="#FFFFFF" opacity="0.85" />
              </g>
            ))}
          {mode === 'dark' && <rect x="-2.6" y="-2.6" width="90.2" height="57.4" rx="4" fill={`url(#${id}night)`} />}
          {goal}
          {isTurns ? (
            // A toy car that looks up, its lights on the place ahead.
            <g transform="translate(42.5 25)">
              <path d="M-3.6 -6 -7 -19H7L3.6 -6Z" fill="#FFE27A" opacity="0.75" />
              {[[-7.6, -4.6], [4.8, -4.6], [-7.6, 4], [4.8, 4]].map(([x, y]) => <rect key={`${x} ${y}`} x={x} y={y} width="2.8" height="5" rx="1.4" fill="#18204C" />)}
              <rect x="-5.8" y="-7.4" width="11.6" height="18" rx="4.6" fill="#7C4DDB" />
              <g transform="translate(0 0) scale(0.72)">{zero}</g>
            </g>
          ) : (
            <g transform={mode === 'dark' ? 'translate(25.5 35.5)' : 'translate(8.5 42)'}>{zero}</g>
          )}
        </g>
        {isTurns &&
          ORDERS.map(({ x, color, side, sign }) => (
            <g key={x} transform={`translate(${x} 67)`}>
              <circle cy="3.4" r="10" fill="#1E2A5A" opacity="0.22" />
              <circle cy="1.8" r="10" fill={side} />
              <circle r="10" fill={color} />
              <path d="M-6.4 -4.6q1.6 -2.6 4.2 -3.4" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
              <path d={sign} fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ))}
      </Scene>
    </Look>
  );
}

export const cover: EngineCover = { icon: 'maze', Cover };
