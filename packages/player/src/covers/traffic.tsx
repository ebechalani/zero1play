import { useId, type ReactNode } from 'react';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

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

const WHITE = '#F4F7FF';
/** What lies around the park, and who stands in the way of the taxi. */
const PLACES = {
  garden: { ground: ['#A9E27C', '#4FB25B'], blocker: { paint: 'yellow', side: '#D97F12' } },
  beach: { ground: ['#FFF1C9', '#EFC27B'], blocker: { paint: 'white', side: '#8E9CD0' } },
  city: { ground: ['#FFEBDD', '#EFB59F'], blocker: { paint: 'fire', side: '#A32A1C' } },
} as const;
type Around = keyof typeof PLACES;

const Bus = () => (
  <>
    <path d="M6 3.6H40M6 13.4H40" stroke="#33417F" strokeWidth="1.5" strokeDasharray="5 2.4" />
    <rect x="42" y="3.4" width="4.4" height="10.2" rx="2.1" fill="#33417F" />
    {[11, 23, 35].map((x) => (
      <g key={x}>
        <circle cx={x} cy="8.5" r="3.7" fill="#FFFFFF" />
        <circle cx={x} cy="8.5" r="2.3" fill="#7CCBFF" />
      </g>
    ))}
  </>
);
const MilkLorry = () => (
  <>
    <path d="M35.6 1.7h8.4a5 5 0 0 1 5 5v3.6a5 5 0 0 1-5 5h-8.4Z" fill="#3474F5" />
    <rect x="34" y="3" width="1.8" height="11" fill="#33417F" />
    <rect x="38" y="3.6" width="8" height="9.8" rx="3" fill="#33417F" />
    <rect x="38" y="4.2" width="4.6" height="8.6" rx="2" fill="#6A9BFF" />
    <g fill="#33417F">
      <ellipse cx="7" cy="5" rx="4" ry="2.6" />
      <ellipse cx="16" cy="12" rx="4.6" ry="2.4" />
      <ellipse cx="25.6" cy="5.2" rx="3.8" ry="2.5" />
      <ellipse cx="30.4" cy="11.8" rx="2.4" ry="1.9" />
    </g>
    <circle cx="17.6" cy="7.6" r="2" fill="#FF6B6B" />
  </>
);
const FireEngine = () => (
  <>
    <path d="M4 3h33M4 14h33" stroke="#FFFFFF" strokeWidth="1.3" />
    <rect x="38" y="3.4" width="8.6" height="10.2" rx="3" fill="#33417F" />
    <rect x="37" y="3.8" width="6" height="9.4" rx="2.4" fill="#FF7B4F" />
    <circle cx="6.6" cy="8.5" r="3.2" fill="#FFC933" />
    <circle cx="6.6" cy="8.5" r="1.4" fill="#F2542D" />
    <path d="M12 5.8H37M12 11.2H37M15 5.8v5.4M19 5.8v5.4M23 5.8v5.4M27 5.8v5.4M31 5.8v5.4M35 5.8v5.4" fill="none" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" />
    <circle cx="39.6" cy="5.2" r="1.5" fill="#3AA0FF" />
    <circle cx="39.6" cy="11.8" r="1.5" fill="#3AA0FF" />
  </>
);
const BLOCKERS: Record<Around, () => ReactNode> = { garden: Bus, beach: MilkLorry, city: FireEngine };

const Tree = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle cx="2" cy="3" r="8" fill="#0F5A4B" opacity="0.3" />
    <circle r="8" fill="#2E9E5B" />
    <circle cx="-1" cy="-1.2" r="6.4" fill="#7FD66A" />
    <ellipse cx="-3.4" cy="-4" rx="2" ry="1.1" fill="#FFFFFF" opacity="0.65" transform="rotate(-32 -3.4 -4)" />
  </g>
);
const Umbrella = ({ x, y, color }: { x: number; y: number; color: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle cx="2" cy="3" r="8.6" fill="#8E5A34" opacity="0.3" />
    <circle r="8.6" fill="#FFFFFF" />
    {[0, 90, 180, 270].map((angle) => <path key={angle} d="M0 0V-8.6A8.6 8.6 0 0 1 6.1 -6.1Z" fill={color} transform={`rotate(${angle})`} />)}
    <circle r="1.4" fill="#FFD84D" />
  </g>
);
const House = ({ x, y, light, dark }: { x: number; y: number; light: string; dark: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-7" y="-6" width="20" height="17" rx="2.6" fill="#47249E" opacity="0.25" />
    <rect x="-9" y="-9" width="20" height="17" rx="2.6" fill={dark} />
    <path d="M-8.2 -8.2A2.6 2.6 0 0 1 -6.4 -9H8.4A2.6 2.6 0 0 1 10.2 -8.2L4 -0.5H-2Z" fill={light} />
    <path d="M-8.2 -8.2-2 -0.5-8.2 7.2A2.6 2.6 0 0 1 -9 5.4V-6.4A2.6 2.6 0 0 1 -8.2 -8.2Z" fill={light} opacity="0.5" />
    <path d="M-7.6 -7.6-2 -0.5-7.6 6.6M9.6 -7.6 4 -0.5l5.6 7.1M-2 -0.5H4" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" opacity="0.65" />
    <circle cx="3.4" cy="-5" r="1.7" fill="#FFF3DC" />
    <circle cx="3.4" cy="-5" r="0.8" fill="#47249E" />
  </g>
);
const BESIDE: Record<Around, () => ReactNode> = {
  garden: () => <><Tree x={108} y={14} /><Tree x={109} y={66} /></>,
  beach: () => <><Umbrella x={108} y={14} color="#FF6B6B" /><Umbrella x={109} y={66} color="#14B8A6" /></>,
  city: () => <><House x={107.5} y={14} light="#FF8E84" dark="#E0586A" /><House x={107.5} y={67} light="#BBA2FF" dark="#8B63EC" /></>,
};

function CarPark({ config }: CoverProps) {
  const id = useId();
  const paint = (name: string) => `url(#${id}${name})`;
  const around: Around = config.around in PLACES ? config.around : 'garden';
  const { ground, blocker } = PLACES[around];
  const [Blocker, Beside] = [BLOCKERS[around], BESIDE[around]];
  const colors = [
    ['ground', ...ground], ['asphalt', '#98A5DE', '#5E69AC'], ['red', '#FF8B7E', '#E93640'], ['roof', '#FFE48C', '#FFB81F'], ['yellow', '#FFE48C', '#FFC02A'],
    ['blue', '#8DB4FF', '#2B69EC'], ['pink', '#FFDCEB', '#FF85B5'], ['white', '#FFFFFF', '#E4EAFC'], ['fire', '#FF9D74', '#EC4722'], ['turquoise', '#8FF0E2', '#17B8A6'],
  ];
  return (
    <Scene>
      <defs>
        {colors.map(([name, light, base]) => (
          <linearGradient key={name} id={id + name} x1="0" y1="0" x2="0.7" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset="0.75" stopColor={base} />
          </linearGradient>
        ))}
      </defs>
      <rect x="-30" y="-20" width="180" height="120" fill={paint('ground')} />
      {/* The road leads out of the park. */}
      <rect x="88" y="28.6" width="40" height="24" fill={WHITE} />
      <rect x="-14" y="-6" width="110" height="94" rx="9" fill="#8E9CD0" />
      <rect x="-14" y="-8" width="110" height="94" rx="9" fill={WHITE} />
      <rect x="-9" y="-3" width="100" height="84" rx="5" fill={paint('asphalt')} />
      <rect x="90" y="31.4" width="40" height="18.4" fill="#7480C2" />
      <rect x="-9" y="31.4" width="100" height="18.4" fill="#B4BFF2" opacity="0.4" />
      <path d="M102 40.6h6M113 40.6h6" stroke="#EEF2FF" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M61 35.8l4.8 4.8-4.8 4.8M76 35.8l4.8 4.8-4.8 4.8" fill="none" stroke="#FFD84D" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      {[8, 25, 59, 76].flatMap((x) => [15, 66].map((y) => (
        <path key={`${x} ${y}`} d={`M${x - 1.6} ${y}h3.2M${x} ${y - 1.6}v3.2`} stroke="#EEF2FF" strokeWidth="0.9" strokeLinecap="round" opacity="0.6" />
      )))}
      <g transform="translate(6 -2)">
        <Car x={2.04} y={1.55} long={3} isUp paint={paint(blocker.paint)} side={blocker.side}><Blocker /></Car>
        <Car x={2.96} y={0.05} long={2} paint={paint('blue')} side="#1B46B8">
          <rect x="7" y="3.6" width="18" height="9.8" rx="4" fill="#33417F" />
          <rect x="9" y="4" width="11" height="9" rx="3.4" fill={paint('blue')} />
          <path d="M11 7h7M11 10h7" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
        </Car>
        <Car x={-0.25} y={3.2} long={2} paint={paint('pink')} side="#C9447F">
          <rect x="24" y="3.4" width="5" height="10.2" rx="2.3" fill="#33417F" />
          <path d="M5.4 8.5 14.6 5.4V11.6Z" fill="#EDA84F" stroke="#EDA84F" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="16.4" cy="6.7" r="2.7" fill="#23C4B3" />
          <circle cx="16.4" cy="10.4" r="2.7" fill="#FF6FA5" />
          <circle cx="19.4" cy="8.5" r="2.9" fill="#FFF8E9" />
        </Car>
        <Car x={2.96} y={3.2} long={2} paint={paint('turquoise')} side="#0B6470">
          <rect x="7" y="3.4" width="15.4" height="10.2" rx="3.2" fill="#5A2F3E" />
          <rect x="13" y="4.2" width="5.6" height="4" rx="1.6" fill="#FFF3DC" />
          <rect x="13" y="8.9" width="5.6" height="4" rx="1.6" fill="#FFF3DC" />
          <rect x="22" y="2.9" width="3.6" height="11.2" rx="1.7" fill="#33417F" />
        </Car>
        {/* The taxi with Zero and One. */}
        <Car x={-0.02} y={2} long={2} paint={paint('red')} side="#A51F3F">
          <path d="M5 3.1H28M5 13.9H28" stroke="#FFF6E0" strokeWidth="1.6" />
          <path d="M5 3.1H28M5 13.9H28" stroke="#1E2A5A" strokeWidth="1.6" strokeDasharray="1.6 1.6" />
          <rect x="4.6" y="4.7" width="22.6" height="7.6" rx="3.6" fill="#33417F" />
          <rect x="5" y="4.5" width="15.8" height="8" rx="3.8" fill={paint('roof')} />
          <ellipse cx="9.6" cy="8.5" rx="2.3" ry="2.7" fill="#18204C" stroke="#2F7BF0" strokeWidth="1.4" />
          <rect x="14" y="5.6" width="3.7" height="5.8" rx="1.8" fill="#FFF8E9" />
          <rect x="14.8" y="6.4" width="2.1" height="3.4" rx="1" fill="#18204C" />
          {[6.5, 10.6].map((y) => (
            <g key={y}>
              <circle cx="24" cy={y} r="1.9" fill="#FFFFFF" />
              <circle cx="24.6" cy={y} r="1.1" fill="#1E2A5A" />
            </g>
          ))}
          <path d="M3.4 5q0.4 -1.8 2.2 -2" fill="none" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" opacity="0.8" />
        </Car>
      </g>
      {/* The boom of the gate. */}
      <path d="M93.5 31.4V50" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M93.5 31.4V50" stroke="#FF5D5D" strokeWidth="2.6" strokeDasharray="3 3" />
      {[30.4, 51].map((y) => (
        <g key={y}>
          <circle cx="93.5" cy={y} r="2.9" fill="#E0455A" />
          <circle cx="93" cy={y - 0.6} r="2.2" fill="#FF7B78" />
        </g>
      ))}
      <Beside />
    </Scene>
  );
}

/** A round window looks at the taxi and at what stands in its way. */
const Cover = (props: CoverProps) => <Look x={38.5} y={39} width={68}><CarPark {...props} /></Look>;

export const cover: EngineCover = { icon: 'traffic', Cover };
