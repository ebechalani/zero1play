import { useId, type ReactNode } from 'react';
import { Scene, type EngineCover } from './parts.tsx';

interface CarProps {
  /** Where it stands, in places of the car park. */
  x: number;
  y: number;
  long: number;
  isUp?: boolean;
  paint: string;
  side: string;
}

const PLACE = 17;
const LAMP = '#FFEFA6';

/** A vehicle from above, drawn as if it looked to the right, and turned when it stands upright. */
function Car({ x, y, long, isUp, paint, side, children }: CarProps & { children: ReactNode }) {
  const length = long * PLACE;
  return (
    <g transform={`translate(${x * PLACE} ${y * PLACE})`}>
      <g transform={isUp ? `translate(0 ${length}) rotate(-90)` : undefined}>
        {[4.4, length - 8.6].map((wheel) => (
          <g key={wheel} fill="#1E2A5A">
            <rect x={wheel} y="0.5" width="5" height="3" rx="1.4" />
            <rect x={wheel} y="13.5" width="5" height="3" rx="1.4" />
          </g>
        ))}
        <rect x={isUp ? 0 : 1.6} y={isUp ? 2.6 : 3.4} width={length - 1.6} height="13.6" rx="5" fill="#1B1F5E" opacity="0.3" />
        <rect x={isUp ? -0.4 : 0.8} y={isUp ? 1.7 : 2.7} width={length - 1.6} height="13.6" rx="5" fill={side} />
        <rect x="0.8" y="1.7" width={length - 1.6} height="13.6" rx="5" fill={paint} />
        {children}
        <ellipse cx={length - 1.8} cy="4.9" rx="1.2" ry="1.9" fill={LAMP} />
        <ellipse cx={length - 1.8} cy="12.1" rx="1.2" ry="1.9" fill={LAMP} />
      </g>
    </g>
  );
}

function Cover() {
  const id = useId();
  const paint = (name: string) => `url(#${id}${name})`;
  return (
    <Scene>
      <defs>
        {[['grass', '#A9E27C', '#4FB25B'], ['asphalt', '#98A5DE', '#5E69AC'], ['red', '#FF8B7E', '#E93640'], ['roof', '#FFE48C', '#FFB81F'], ['yellow', '#FFE48C', '#FFC02A'], ['blue', '#8DB4FF', '#2B69EC'], ['pink', '#FFDCEB', '#FF85B5']].map(([name, light, base]) => (
          <linearGradient key={name} id={id + name} x1="0" y1="0" x2="0.7" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset="0.75" stopColor={base} />
          </linearGradient>
        ))}
      </defs>
      <rect width="120" height="80" fill={paint('grass')} />
      {/* The road leads out of the park. */}
      <rect x="80" y="28.6" width="40" height="24" fill="#F4F7FF" />
      <rect x="70" y="31.4" width="50" height="18.4" fill="#7480C2" />
      <path d="M97 40.6h7M110 40.6h7" stroke="#EEF2FF" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="-14" y="-6" width="104" height="94" rx="9" fill="#8E9CD0" />
      <rect x="-14" y="-8" width="104" height="94" rx="9" fill="#F4F7FF" />
      <rect x="-9" y="-3" width="94" height="84" rx="5" fill={paint('asphalt')} />
      <rect x="70" y="31.4" width="26" height="18.4" fill="#7480C2" />
      <rect x="-9" y="32" width="104" height="17" fill="#B4BFF2" opacity="0.45" />
      <path d="M62 36.4l4.2 4.2-4.2 4.2" fill="none" stroke="#FFD84D" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      {[[8, 32], [25, 32], [59, 32], [76, 32], [8, 49], [59, 49], [8, 66], [25, 66], [76, 15], [59, 15], [59, 66]].map(([x, y]) => (
        <path key={`${x} ${y}`} d={`M${x - 1.6} ${y}h3.2M${x} ${y - 1.6}v3.2`} stroke="#EEF2FF" strokeWidth="0.9" strokeLinecap="round" opacity="0.6" />
      ))}
      <g transform="translate(8 -2)">
        {/* The bus stands across the way. */}
        <Car x={2.02} y={1.55} long={3} isUp paint={paint('yellow')} side="#D97F12">
          <path d="M6 3.6H40M6 13.4H40" stroke="#33417F" strokeWidth="1.5" strokeDasharray="5 2.4" />
          <rect x="42" y="3.4" width="4.4" height="10.2" rx="2.1" fill="#33417F" />
          {[11, 23, 35].map((x) => (
            <g key={x}>
              <circle cx={x} cy="8.5" r="3.7" fill="#FFFFFF" />
              <circle cx={x} cy="8.5" r="2.3" fill="#7CCBFF" />
            </g>
          ))}
        </Car>
        <Car x={0.02} y={0} long={3} paint={paint('blue')} side="#1B46B8">
          <rect x="8" y="3.4" width="33" height="10.2" rx="4" fill="#33417F" />
          <rect x="11" y="3.8" width="24" height="9.4" rx="3.6" fill={paint('blue')} />
          <path d="M14 7h18M14 10h18" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        </Car>
        <Car x={-0.6} y={3.2} long={2} paint={paint('pink')} side="#C9447F">
          <rect x="24" y="3.4" width="5" height="10.2" rx="2.3" fill="#33417F" />
          <path d="M5.4 8.5 14.6 5.4V11.6Z" fill="#EDA84F" stroke="#EDA84F" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="16.4" cy="6.7" r="2.7" fill="#23C4B3" />
          <circle cx="16.4" cy="10.4" r="2.7" fill="#FF6FA5" />
          <circle cx="19.4" cy="8.5" r="2.9" fill="#FFF8E9" />
        </Car>
        <Car x={3.02} y={3.2} long={2} paint={paint('blue')} side="#1B46B8">
          <rect x="7" y="3.6" width="18" height="9.8" rx="4" fill="#33417F" />
          <rect x="9" y="4" width="11" height="9" rx="3.4" fill={paint('blue')} />
        </Car>
        {/* The taxi with Zero and One. */}
        <Car x={-0.05} y={2.02} long={2} paint={paint('red')} side="#A51F3F">
          <path d="M5 3.1H28M5 13.9H28" stroke="#FFF6E0" strokeWidth="1.6" />
          <path d="M5 3.1H28M5 13.9H28" stroke="#1E2A5A" strokeWidth="1.6" strokeDasharray="1.6 1.6" />
          <rect x="4.6" y="4.7" width="22.6" height="7.6" rx="3.6" fill="#33417F" />
          <rect x="5" y="4.5" width="15.8" height="8" rx="3.8" fill={paint('roof')} />
          <ellipse cx="9.6" cy="8.5" rx="2.3" ry="2.7" fill="#18204C" stroke="#2F7BF0" strokeWidth="1.4" />
          <rect x="14" y="5.6" width="3.7" height="5.8" rx="1.8" fill="#FFF8E9" />
          <rect x="14.8" y="6.4" width="2.1" height="3.4" rx="1" fill="#18204C" />
          <circle cx="24" cy="6.5" r="1.9" fill="#FFFFFF" />
          <circle cx="24" cy="10.6" r="1.9" fill="#FFFFFF" />
          <circle cx="24.6" cy="6.5" r="1.1" fill="#1E2A5A" />
          <circle cx="24.6" cy="10.6" r="1.1" fill="#1E2A5A" />
          <path d="M3.4 5q0.4 -1.8 2.2 -2" fill="none" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" opacity="0.8" />
        </Car>
      </g>
      {/* The boom of the gate. */}
      <path d="M87.6 31.4V50" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M87.6 31.4V50" stroke="#FF5D5D" strokeWidth="2.6" strokeDasharray="3 3" />
      {[30.4, 51].map((y) => (
        <g key={y}>
          <circle cx="87.6" cy={y} r="2.9" fill="#E0455A" />
          <circle cx="87.1" cy={y - 0.6} r="2.2" fill="#FF7B78" />
        </g>
      ))}
      {[[104, 15], [105, 66]].map(([x, y]) => (
        <g key={y}>
          <circle cx={x + 2} cy={y + 3} r="8" fill="#0F5A4B" opacity="0.3" />
          <circle cx={x} cy={y} r="8" fill="#2E9E5B" />
          <circle cx={x - 1} cy={y - 1.2} r="6.4" fill="#7FD66A" />
          <ellipse cx={x - 3.4} cy={y - 4} rx="2" ry="1.1" fill="#FFFFFF" opacity="0.65" transform={`rotate(-32 ${x - 3.4} ${y - 4})`} />
        </g>
      ))}
    </Scene>
  );
}

export const cover: EngineCover = { icon: 'traffic', Cover };
