import { useId } from 'react';

/** Walls, roof, and the door in the shade of the roof. */
const LOOKS = [
  { wall: '#FFE4BD', roof: '#FF6B6B', deep: '#C23A56' },
  { wall: '#C9F2EA', roof: '#14B8A6', deep: '#0B6470' },
  { wall: '#FFDCEA', roof: '#8B5CF6', deep: '#5A2BC4' },
  { wall: '#D9E5FF', roof: '#3F78F2', deep: '#1B46B8' },
  { wall: '#FFEFB8', roof: '#FF9640', deep: '#C2521A' },
];
/** Who looks out: ears, and the colour of the fur. */
const RESIDENTS = [
  { fur: '#C98A4B', ears: 'round' }, { fur: '#FFFFFF', ears: 'long' }, { fur: '#FF9640', ears: 'pointed' }, { fur: '#FBD45C', ears: 'none' }, { fur: '#8FD06B', ears: 'high' },
] as const;

function Resident({ kind }: { kind: number }) {
  const { fur, ears } = RESIDENTS[kind % RESIDENTS.length];
  return (
    <g>
      {ears === 'round' && [-11, 11].map((x) => <circle key={x} cx={x} cy="-10" r="5.5" fill={fur} />)}
      {ears === 'high' && [-7, 7].map((x) => <circle key={x} cx={x} cy="-10" r="6" fill={fur} />)}
      {ears === 'long' && [-6, 6].map((x) => <ellipse key={x} cx={x} cy="-15" rx="3.6" ry="10" fill={fur} transform={`rotate(${x * 1.5} ${x} -10)`} />)}
      {ears === 'pointed' && [-1, 1].map((side) => <path key={side} d="M4-9 14-17 15-3Z" transform={`scale(${side} 1)`} fill={fur} stroke={fur} strokeWidth="3" strokeLinejoin="round" />)}
      <circle r="14.5" cy="2" fill={fur} />
      <path d="M12.5-4a14.5 14.5 0 0 1-18 19.4A16 16 0 0 0 12.5-4Z" fill="#1E2A5A" opacity=".12" />
      {[-5.6, 5.6].map((x) => <g key={x}><ellipse cx={x} cy="1" rx="2" ry="2.6" fill="#1E2A5A" /><circle cx={x - 0.6} cy="0" r=".8" fill="#FFF" /></g>)}
      {[-9, 9].map((x) => <circle key={x} cx={x} cy="6" r="2.3" fill="#FF6B6B" opacity=".4" />)}
      {ears === 'none' ? <path d="M-2.6 4.6h5.2L0 8.4Z" fill="#F0801A" stroke="#F0801A" strokeLinejoin="round" /> : <path d="M-2.8 6q2.8 3 5.6 0" fill="none" stroke="#1E2A5A" strokeWidth="1.6" strokeLinecap="round" />}
    </g>
  );
}

const ROOF = 'M60 13 109 63H11Z';

export interface HouseToyProps {
  /** Which house of the street this is. */
  place: number;
  /** Somebody is at home: the light is on. */
  isLit: boolean;
  text: string;
  /** How the number looks. `asked` glows, `later` waits for its turn. */
  look: 'known' | 'asked' | 'later' | 'typed' | 'refused' | 'right';
}

/** A house as a toy, 120 x 176. Its number stands on a large sign. */
export function HouseToy({ place, isLit, text, look }: HouseToyProps) {
  const id = useId();
  const { wall, roof, deep } = LOOKS[place % LOOKS.length];
  const size = text.length <= 2 ? 35 : text.length === 3 ? 32 : 27;
  return (
    <svg viewBox="0 0 120 176" className="nl-house-toy" data-look={look} aria-hidden>
      <defs>
        <linearGradient id={`${id}volume`} x2="1" y2=".7">
          <stop offset="0" stopColor="#FFF" stopOpacity=".55" />
          <stop offset=".45" stopColor="#FFF" stopOpacity="0" />
          <stop offset="1" stopColor={deep} stopOpacity=".42" />
        </linearGradient>
        <clipPath id={`${id}window`}><circle cx="60" cy="45" r="17.5" /></clipPath>
      </defs>
      <rect x="82" y="12" width="15" height="42" rx="7" fill={deep} />
      <ellipse cx="89.5" cy="17" rx="7.5" ry="4" fill={roof} />
      <rect x="17" y="58" width="86" height="114" rx="15" fill={wall} />
      <rect x="17" y="58" width="86" height="114" rx="15" fill={`url(#${id}volume)`} />
      <path d="M22 76c24 8 52 8 76 0v-8H22Z" fill={deep} opacity=".22" />
      <path d={ROOF} transform="translate(0 4)" fill={deep} stroke={deep} strokeWidth="17" strokeLinejoin="round" />
      <path d={ROOF} fill={roof} stroke={roof} strokeWidth="17" strokeLinejoin="round" />
      <path d={ROOF} fill={`url(#${id}volume)`} stroke={`url(#${id}volume)`} strokeWidth="17" strokeLinejoin="round" />
      <path d="M27 37 38 26" stroke="#FFF" strokeWidth="6" strokeLinecap="round" opacity=".75" />
      <circle cx="60" cy="46" r="22" fill={deep} />
      <circle cx="60" cy="45" r="21.5" fill="#FFF" />
      <circle cx="60" cy="45" r="17.5" fill={isLit ? '#FFE88A' : '#27327C'} />
      <g clipPath={`url(#${id}window)`}>
        {isLit ? (
          <g transform="translate(60 51)"><g className="nl-resident"><Resident kind={place} /></g></g>
        ) : (
          <path d="M46 40q8-9 18-8" fill="none" stroke="#7F8CD8" strokeWidth="4" strokeLinecap="round" />
        )}
      </g>
      {/* The door and two round windows. */}
      <path d="M46 172v-23a14 14 0 0 1 28 0v23Z" fill={deep} />
      <path d="M48.5 172v-22a11.5 11.5 0 0 1 23 0v22Z" fill={roof} />
      <circle cx="67" cy="158" r="2.2" fill="#FFE08A" />
      {[32, 88].map((x) => <g key={x}><circle cx={x} cy="150" r="8" fill="#FFF" /><circle cx={x} cy="150" r="5.6" fill={isLit ? '#FFD84D' : '#27327C'} /></g>)}
      <g className="nl-sign">
        <rect x="10" y="84" width="100" height="44" rx="16" fill={deep} opacity=".4" />
        <rect className="nl-sign-board" x="10" y="80" width="100" height="44" rx="16" />
        <text x="60" y={102 + size * 0.36} textAnchor="middle" fontSize={size}>{text}</text>
      </g>
    </svg>
  );
}
