// The friends at the table: circles and capsules of soft vinyl. All of them have the same eyes, so
// everybody can see where they look, and nobody ever looks cross.
import type { ReactNode } from 'react';
import type { FriendId } from './logic.ts';

export type Mood = 'calm' | 'curious' | 'happy';

interface Look {
  light: string;
  base: string;
  deep: string;
  /** Inner ears and the round part around the mouth. */
  soft: string;
  /** The scarf, and the plate that belongs to this friend. */
  own: 'coral' | 'turquoise' | 'yellow' | 'purple' | 'leaf' | 'blue' | 'orange' | 'pink';
}
export const LOOKS: Record<FriendId, Look> = {
  bear: { light: '#FFD9A0', base: '#E9A35A', deep: '#B86C33', soft: '#FFEBCB', own: 'turquoise' },
  rabbit: { light: '#FFFFFF', base: '#FBE6F0', deep: '#DDA0C4', soft: '#FFB6D3', own: 'purple' },
  frog: { light: '#C9F08D', base: '#6CCB58', deep: '#2E9E5B', soft: '#E9FAC4', own: 'coral' },
  chick: { light: '#FFF0A6', base: '#FFCB3D', deep: '#EE8F1C', soft: '#FFF5CC', own: 'blue' },
  elephant: { light: '#C3D8FF', base: '#7FA6F8', deep: '#4468CF', soft: '#FFC9DF', own: 'yellow' },
  pig: { light: '#FFD9E8', base: '#FF9DC3', deep: '#D95C95', soft: '#FFC4DB', own: 'leaf' },
  cat: { light: '#FFD0A1', base: '#FF9C4A', deep: '#DB5F22', soft: '#FFF1E0', own: 'pink' },
  panda: { light: '#FFFFFF', base: '#EEF2FF', deep: '#A9B7E2', soft: '#FFFFFF', own: 'orange' },
};
const SCARF = { coral: '#FF6B6B', turquoise: '#14B8A6', yellow: '#FBBF24', purple: '#8B5CF6', leaf: '#5CC45A', blue: '#3B7BF0', orange: '#FF9640', pink: '#FF7DB2' };
const INK = '#1E2A5A';

const skin = (id: FriendId) => `url(#share-${id})`;

/** The colours of the friends who are here. Once for the whole stage. */
export const FriendPaints = ({ friends }: { friends: readonly FriendId[] }) => (
  <svg className="share-paints" aria-hidden>
    <defs>
      {friends.map((id) => (
        <radialGradient key={id} id={`share-${id}`} cx=".36" cy=".26" r=".82">
          <stop offset="0" stopColor={LOOKS[id].light} />
          <stop offset=".52" stopColor={LOOKS[id].base} />
          <stop offset="1" stopColor={LOOKS[id].deep} />
        </radialGradient>
      ))}
    </defs>
  </svg>
);

const both = (draw: (side: 1 | -1) => ReactNode) => ([-1, 1] as const).map((side) => <g key={side}>{draw(side)}</g>);

/** What is behind the head. */
function Ears({ id }: { id: FriendId }) {
  const { soft, deep } = LOOKS[id];
  switch (id) {
    case 'bear':
      return both((side) => <><circle cx={side * 47} cy="-60" r="23" fill={skin(id)} /><circle cx={side * 46} cy="-57" r="12" fill={soft} /></>);
    case 'panda':
      return both((side) => <><circle cx={side * 48} cy="-60" r="23" fill={INK} /><ellipse cx={side * 48 - 7} cy="-69" rx="6" ry="4" fill="#8593C4" transform={`rotate(-30 ${side * 48 - 7} -69)`} /></>);
    case 'rabbit':
      return both((side) => <g transform={`translate(${side * 27} -84) rotate(${side * 11})`}><rect x="-15" y="-38" width="30" height="78" rx="15" fill={skin(id)} /><rect x="-7" y="-28" width="14" height="56" rx="7" fill={soft} /></g>);
    case 'cat':
      return both((side) => <><path d={`M${side * 64}-34Q${side * 68}-92 ${side * 54}-90 ${side * 36}-88 ${side * 14}-66Z`} fill={skin(id)} /><path d={`M${side * 54}-48Q${side * 57}-76 ${side * 50}-75 ${side * 40}-74 ${side * 28}-62Z`} fill="#FFC0A8" /></>);
    case 'pig':
      return both((side) => <path d={`M${side * 62}-40Q${side * 78}-82 ${side * 62}-84 ${side * 36}-84 ${side * 22}-64Z`} fill={deep} />);
    case 'elephant':
      return both((side) => <><ellipse cx={side * 70} cy="-22" rx="31" ry="41" fill={skin(id)} /><ellipse cx={side * 72} cy="-18" rx="18" ry="27" fill={soft} opacity=".8" /></>);
    case 'frog':
      return both((side) => <circle cx={side * 32} cy="-60" r="25" fill={skin(id)} />);
    case 'chick':
      return <>{[[-13, -84, -32], [0, -90, 0], [13, -84, 32]].map(([x, y, turn]) => <rect key={x} x={x - 6} y={y - 15} width="12" height="34" rx="6" fill={turn === 0 ? LOOKS.chick.base : deep} transform={`rotate(${turn} ${x} ${y + 14})`} />)}</>;
  }
}

/** Where the eyes are: apart from the middle, and how high. */
const EYES: Partial<Record<FriendId, [x: number, y: number]>> = { frog: [32, -61], elephant: [29, -30], chick: [28, -26] };

/** What stands in the middle of the face. The mouth lies below it. */
function Nose({ id }: { id: FriendId }) {
  const { soft, deep } = LOOKS[id];
  switch (id) {
    case 'elephant':
      return <><path d="M0-14V22Q0 44 20 44" fill="none" stroke={deep} strokeWidth="27" strokeLinecap="round" /><path d="M-1-16V20Q-1 41 19 41" fill="none" stroke="#8DB0FA" strokeWidth="23" strokeLinecap="round" /><path d="M-8 4h11M-8 15h11" stroke={deep} strokeWidth="3.4" strokeLinecap="round" opacity=".5" /></>;
    case 'pig':
      return <><ellipse cx="0" cy="1" rx="25" ry="17" fill={deep} /><ellipse cx="0" cy="-1.500" rx="24" ry="15.500" fill="#FFB9D5" />{both((side) => <ellipse cx={side * 9} cy="-1" rx="3.600" ry="5.600" fill="#B4407A" />)}</>;
    case 'chick':
      return null;
    case 'frog':
      return <>{both((side) => <circle cx={side * 7} cy="-22" r="2.600" fill="#1B7256" />)}</>;
    default:
      return <><ellipse cx="0" cy="10" rx="31" ry="23" fill={soft} /><ellipse cx="0" cy="-3" rx="9.500" ry="6.800" fill={id === 'rabbit' || id === 'cat' ? '#F06A9B' : INK} /><ellipse cx="-3" cy="-5.400" rx="3" ry="1.700" fill="#FFF" opacity=".75" /></>;
  }
}

/** Where the mouth is, and how wide. */
const MOUTHS: Partial<Record<FriendId, [x: number, y: number, size: number]>> = { frog: [0, -8, 1.7], pig: [0, 23, 1], elephant: [-24, 18, 0.8] };

function Mouth({ id, mood }: { id: FriendId; mood: Mood }) {
  if (id === 'chick') {
    const open = mood === 'calm' ? 3 : 10;
    return <><ellipse cx="0" cy={open} rx="13" ry="8" fill="#D9591B" />{mood !== 'calm' && <ellipse cx="0" cy="3" rx="11" ry="7" fill="#A92B55" />}<path d="M-19-2Q-12-15 0-15T19-2Q12 7 0 7T-19-2Z" fill="#FF9640" /><ellipse cx="-6" cy="-9" rx="5" ry="2.200" fill="#FFF" opacity=".6" transform="rotate(-18 -6 -9)" /></>;
  }
  const [x, y, size] = MOUTHS[id] ?? [0, 13, 1];
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {mood === 'happy' ? (
        <><path d="M-13-1Q0 3 13-1 12 14 0 14T-13-1Z" fill="#7B2247" stroke="#7B2247" strokeWidth="3" strokeLinejoin="round" /><ellipse cx="0" cy="11" rx="6.500" ry="4" fill="#FF8FA3" /></>
      ) : mood === 'curious' ? (
        <ellipse cx="0" cy="5" rx="5.500" ry="6.500" fill="#7B2247" />
      ) : (
        <path d="M-11 1Q-5.500 8 0 2.500 5.500 8 11 1" fill="none" stroke={INK} strokeWidth="3.600" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </g>
  );
}

export interface FriendProps {
  id: FriendId;
  mood: Mood;
  /** Where the friend looks: from -1 to 1 to the right, and down. */
  look: readonly [x: number, y: number];
  /** The birthday child. */
  hasHat?: boolean;
}

/** A friend down to the edge of the table. */
export function Friend({ id, mood, look: [lookX, lookY], hasHat = false }: FriendProps) {
  const { deep, soft, own } = LOOKS[id];
  const [eyeX, eyeY] = EYES[id] ?? [26, -32];
  return (
    <svg viewBox="-100 -125 200 225" className="share-friend-svg" data-mood={mood} aria-hidden>
      <ellipse cx="0" cy="84" rx="54" ry="56" fill={skin(id)} />
      <ellipse cx="0" cy="92" rx="32" ry="40" fill={soft} opacity={id === 'elephant' ? 0.35 : 0.75} />
      <g className="share-head">
        <Ears id={id} />
        <ellipse cx="0" cy="-16" rx="67" ry="58" fill={skin(id)} />
        {id === 'cat' && <g fill={deep} opacity=".75">{[-12, 0, 12].map((x) => <rect key={x} x={x - 3} y={x === 0 ? -72 : -69} width="6" height={x === 0 ? 17 : 12} rx="3" />)}</g>}
        {id === 'panda' && both((side) => <ellipse cx={side * 27} cy="-29" rx="18" ry="21" fill={INK} transform={`rotate(${side * 24} ${side * 27} -29)`} />)}
        {both((side) => <ellipse cx={side * 45} cy="2" rx="11" ry="7.500" fill="#FF7D94" opacity=".45" />)}
        <ellipse cx="-37" cy="-54" rx="15" ry="7" fill="#FFF" opacity=".6" transform="rotate(-34 -37 -54)" />
        <Nose id={id} />
        <Mouth id={id} mood={mood} />
        {both((side) => (
          <g transform={`translate(${side * eyeX} ${eyeY})`}>
            {mood === 'happy' ? (
              <path d="M-10 4Q0-11 10 4" fill="none" stroke={id === 'panda' ? '#FFF' : INK} strokeWidth="6" strokeLinecap="round" />
            ) : (
              <g className="share-eye">
                <circle r="14.500" fill="#FFFDF8" />
                <g transform={`translate(${lookX * 5.4} ${lookY * 4.6})`}><circle r="8.800" fill={INK} /><circle cx="-2.800" cy="-3.400" r="3" fill="#FFF" /></g>
              </g>
            )}
            {mood === 'curious' && <rect x="-9" y="-24" width="18" height="5" rx="2.500" fill={id === 'panda' ? '#8593C4' : deep} transform={`rotate(${side * 10})`} />}
          </g>
        ))}
        {hasHat && <Hat />}
      </g>
      <path d="M-42 41Q0 62 42 41" fill="none" stroke={SCARF[own]} strokeWidth="15" strokeLinecap="round" />
      <path d="M-38 38Q-22 47-6 49" fill="none" stroke="#FFF" strokeWidth="3.600" strokeLinecap="round" opacity=".55" />
    </svg>
  );
}

const Hat = () => (
  <g transform="translate(4 -70) rotate(7)">
    <path d="M-29 6Q-4-60 0-60T29 6Q0 17-29 6Z" fill="#D8367E" />
    <path d="M-29 4Q-4-60 0-60T24 5Q-2 13-29 4Z" fill="#FF7DB2" />
    <path d="M-21-14Q0-4 20-15L15-28Q0-20-14-30ZM-9-43Q0-38 9-44L5-54H-5Z" fill="#FFE08A" />
    <circle cx="0" cy="-60" r="11" fill="#F08C1A" /><circle cx="-1.200" cy="-61.500" r="9.400" fill="#FFD04F" /><circle cx="-4" cy="-65" r="2.800" fill="#FFF" />
  </g>
);

/** Two paws on the edge of the table. They lie in front of it. */
export const Paws = ({ id }: { id: FriendId }) => (
  <svg viewBox="-100 -20 200 40" className="share-paws" aria-hidden>
    {both((side) => <><ellipse cx={side * 60} cy="3" rx="21" ry="14" fill={LOOKS[id].deep} opacity=".55" /><ellipse cx={side * 60} cy="0" rx="21" ry="14" fill={id === 'panda' ? INK : skin(id)} /><ellipse cx={side * 60 - 7} cy="-6" rx="6" ry="3" fill="#FFF" opacity=".55" /></>)}
  </svg>
);
