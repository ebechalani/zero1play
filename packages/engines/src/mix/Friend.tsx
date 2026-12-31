// The chameleon on its pot, or on its ball in the theatre. It takes the colour that children mix, and its
// tail hangs in front of the colour that it wants: side by side everybody sees whether they are the same.
import { useState, type ReactNode } from 'react';
import { FitText } from '@zero1/engine-sdk';

export type Mood = 'curious' | 'puzzled' | 'hopeful' | 'delighted';

const TAIL = 'M84 150C44 146 26 178 32 214C37 246 76 250 82 224C86 204 62 194 53 211';
const BACK = [[78, 128], [90, 113], [105, 102], [121, 95]] as const;

/** The whole skin in one colour. With a `rim` it reaches out a little farther, as a seam of light. */
const Skin = ({ paint, rim = 0 }: { paint: string; rim?: number }) => (
  <g fill={paint} stroke={rim > 0 ? paint : undefined} strokeWidth={rim}>
    <path d={TAIL} fill="none" stroke={paint} strokeWidth={17 + rim} strokeLinecap="round" />
    {BACK.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={8 - i * 0.6} />)}
    <path d="M70 156C62 122 88 98 124 98C152 98 170 118 168 146C166 170 150 180 122 180H96C78 180 73 170 70 156Z" />
    <path d="M124 96C108 62 124 28 158 34C176 37 186 48 190 62L160 96Z" />
    <path d="M120 92C120 66 140 50 166 50C196 50 224 74 226 98C227 120 206 132 176 132C144 132 120 118 120 92Z" />
    <rect x="80" y="144" width="24" height="42" rx="12" transform="rotate(8 92 165)" />
    <rect x="136" y="140" width="24" height="46" rx="12" transform="rotate(-8 148 163)" />
  </g>
);

const MOUTHS: Record<Mood, ReactNode> = {
  curious: <path d="M172 116Q192 124 212 110" />,
  puzzled: <path d="M182 114Q189 110 196 114T208 111" />,
  hopeful: <path d="M166 111Q190 130 214 105" />,
  delighted: <path d="M164 108Q190 118 216 101Q212 130 190 128Q170 126 164 108Z" fill="#A92B55" />,
};
/** Where the pupils look. A curious chameleon looks at what it wants. */
const LOOKS: Record<Mood, [number, number]> = { curious: [-5, 6], puzzled: [5, 5], hopeful: [5, 2], delighted: [0, 0] };

function Face({ mood }: { mood: Mood }) {
  const [x, y] = LOOKS[mood];
  return (
    <>
      <circle cx="166" cy="80" r="23" fill="#fff" opacity="0.28" />
      <circle cx="166" cy="80" r="18" fill="#FFF6DC" />
      <circle cx="168" cy="82" r="18" fill="none" stroke="#E9C98F" strokeWidth="3" opacity="0.6" />
      {mood === 'delighted' ? (
        <path d="M156 84Q166 70 176 84" fill="none" stroke="#1E2A5A" strokeWidth="6" strokeLinecap="round" />
      ) : (
        <g className="mix-pupil" style={{ transform: `translate(${x}px, ${y}px)` }}>
          <ellipse cx="166" cy="80" rx="9.500" ry="11" fill="#1E2A5A" />
          <circle cx="162.500" cy="75.500" r="3.400" fill="#fff" />
        </g>
      )}
      {mood === 'puzzled' && <path d="M149 53Q161 43 175 51" fill="none" stroke="#1E2A5A" strokeWidth="5" strokeLinecap="round" />}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g stroke="#FFF6DC" strokeWidth="11" opacity="0.75">{MOUTHS[mood]}</g>
        <g stroke="#1E2A5A" strokeWidth="5">{MOUTHS[mood]}</g>
      </g>
      {mood === 'delighted' && <path d="M178 124Q190 117 203 121Q196 128 190 127.500Z" fill="#FF8FBC" />}
      <ellipse cx="148" cy="108" rx="9" ry="6.500" fill="#FF6B6B" opacity="0.4" />
    </>
  );
}

const Pot = ({ paint }: { paint: string }) => (
  <>
    <ellipse cx="122" cy="290" rx="88" ry="9" fill="#1E2A5A" opacity="0.2" />
    <path d="M42 184H200L192 268C191 282 180 290 166 290H76C62 290 51 282 50 268Z" fill={paint} />
    <path d="M42 184H200L192 268C191 282 180 290 166 290H76C62 290 51 282 50 268Z" fill="url(#mix-round)" />
    <path d="M58 202L63 262" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity="0.6" />
    <rect x="30" y="170" width="182" height="24" rx="12" fill="#C9B48C" />
    <rect x="30" y="168" width="182" height="22" rx="11" fill="#FFF8E6" />
    <rect x="46" y="172" width="60" height="5" rx="2.500" fill="#fff" />
    {/* A drip shows that this is full of paint. */}
    <path d="M168 172H200V198A7 7 0 0 1 186 198V192A5 5 0 0 0 176 192V204A4 4 0 0 1 168 204Z" fill={paint} />
    <path d="M190 178V196" stroke="#fff" strokeWidth="3.500" strokeLinecap="round" opacity="0.55" />
  </>
);

const Ball = ({ paint }: { paint: string }) => (
  <>
    <circle cx="120" cy="232" r="78" fill={paint} opacity="0.22" />
    <ellipse cx="122" cy="291" rx="50" ry="7" fill="#070B22" opacity="0.45" />
    <circle cx="120" cy="232" r="58" fill={paint} />
    <circle cx="120" cy="232" r="58" fill="url(#mix-ball)" />
    <ellipse cx="146" cy="196" rx="13" ry="7" fill="#fff" opacity="0.8" transform="rotate(30 146 196)" />
  </>
);

export interface FriendProps {
  /** What it sits on, in the colour that it wants to have. */
  on: 'pot' | 'ball';
  wanted: string;
  /** The name of that colour. */
  name: string;
  skin: string;
  mood: Mood;
}

export function Friend({ on, wanted, name, skin, mood }: FriendProps) {
  const [skins, setSkins] = useState([skin, skin]);
  if (skins[1] !== skin) setSkins([skins[1], skin]);
  return (
    <span className="mix-friend" data-on={on} data-mood={mood}>
      <svg viewBox="0 0 240 300" aria-hidden>
        <defs>
          <linearGradient id="mix-round" x1="0" x2="1" y2="0.25">
            <stop offset="0" stopColor="#fff" stopOpacity="0.25" />
            <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.68" stopColor="#241a5e" stopOpacity="0" />
            <stop offset="1" stopColor="#241a5e" stopOpacity="0.36" />
          </linearGradient>
          <radialGradient id="mix-ball" cx="0.4" cy="0.34" r="0.7">
            <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.7" stopColor="#241a5e" stopOpacity="0" />
            <stop offset="1" stopColor="#241a5e" stopOpacity="0.42" />
          </radialGradient>
          <linearGradient id="mix-skin" gradientUnits="userSpaceOnUse" x1="70" y1="40" x2="190" y2="190">
            <stop offset="0" stopColor="#fff" stopOpacity="0.34" />
            <stop offset="0.36" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.62" stopColor="#241a5e" stopOpacity="0" />
            <stop offset="1" stopColor="#241a5e" stopOpacity="0.34" />
          </linearGradient>
        </defs>
        {on === 'pot' ? <Pot paint={wanted} /> : <Ball paint={wanted} />}
        <g className="mix-chameleon">
          {/* In the dark theatre the moon still shows where it sits. */}
          {on === 'ball' && <g opacity="0.55"><Skin paint="#8FA3F0" rim={5} /></g>}
          <Skin paint={skins[0]} />
          <g key={skins[1]} className="mix-skin"><Skin paint={skins[1]} /></g>
          <path d={TAIL} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.28" transform="translate(-3 -3)" />
          <path d="M70 156C62 122 88 98 124 98C152 98 170 118 168 146C166 170 150 180 122 180H96C78 180 73 170 70 156Z" fill="url(#mix-skin)" />
          {/* The head throws a soft shade on the neck. */}
          <path d="M124 116C132 132 150 138 168 137C164 148 134 146 124 116Z" fill="#241a5e" opacity="0.2" />
          <path d="M124 96C108 62 124 28 158 34C176 37 186 48 190 62L160 96Z" fill="url(#mix-skin)" />
          <path d="M120 92C120 66 140 50 166 50C196 50 224 74 226 98C227 120 206 132 176 132C144 132 120 118 120 92Z" fill="url(#mix-skin)" />
          <rect x="80" y="144" width="24" height="42" rx="12" transform="rotate(8 92 165)" fill="url(#mix-round)" />
          <rect x="136" y="140" width="24" height="46" rx="12" transform="rotate(-8 148 163)" fill="url(#mix-round)" />
          <path d="M126 58Q130 42 146 42" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.7" />
          <Face mood={mood} />
        </g>
      </svg>
      <FitText className="mix-wanted">{name}</FitText>
    </span>
  );
}
