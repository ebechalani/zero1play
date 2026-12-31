import { useId } from 'react';
import { FLAG } from './shape.ts';

const CLOTH = 'M20 15c16-9 30-6 43-1s26 5 41-2c-2 21-2 42 1 61-15 8-28 7-41 2s-28-7-44 1Z';

export interface FlagToyProps {
  text: string;
  /** The cloth hangs to the left, because there is no room on the right. */
  isTurned?: boolean;
  look?: 'asked' | 'right' | 'refused';
}

/** A flag on a pole. Its foot stands exactly on a mark. */
export function FlagToy({ text, isTurned = false, look = 'asked' }: FlagToyProps) {
  const id = useId();
  const size = text.length <= 2 ? 42 : text.length === 3 ? 33 : 26;
  const [light, base, deep] = look === 'right' ? ['#A9E27A', '#3FAE57', '#1B7256'] : look === 'refused' ? ['#FFD0A1', '#FF9640', '#C2521A'] : ['#FFA59B', '#F4525C', '#B52A55'];
  return (
    <svg viewBox={`0 0 ${FLAG.width} ${FLAG.height}`} className="nl-flag-toy" data-look={look} aria-hidden>
      <defs>
        <linearGradient id={`${id}cloth`} x2="1" y2=".55">
          <stop offset="0" stopColor={light} />
          <stop offset=".32" stopColor={base} />
          <stop offset=".6" stopColor={base} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
        <linearGradient id={`${id}pole`}>
          <stop offset="0" stopColor="#FFF" />
          <stop offset=".45" stopColor="#E3EAFB" />
          <stop offset="1" stopColor="#8593C4" />
        </linearGradient>
      </defs>
      {/* Turned around its pole. The number is written the right way in any case. */}
      <g transform={isTurned ? `translate(${FLAG.foot * 2} 0) scale(-1 1)` : undefined}>
        <g className="nl-cloth">
          <path d={CLOTH} transform="translate(1.5 4)" fill={deep} />
          <path d={CLOTH} fill={`url(#${id}cloth)`} />
          <path d="M62 14c13 5 27 5 42-2-2 21-2 42 1 61-15 8-28 7-41 2 3-20 2-41-2-61Z" fill={deep} opacity=".14" />
          <path d="M29 20q9-4 18-3" fill="none" stroke="#FFF" strokeWidth="4.5" strokeLinecap="round" opacity=".7" />
        </g>
        <rect x={FLAG.foot - 4} y="8" width="8" height="136" rx="4" fill={`url(#${id}pole)`} />
        <path d={`M${FLAG.foot - 4} 140h8l-4 10Z`} fill="#8593C4" />
        <circle cx={FLAG.foot} cy="8" r="7.5" fill="#F08C1A" />
        <circle cx={FLAG.foot - 0.6} cy="7.2" r="6.6" fill="#FBBF24" />
        <ellipse cx={FLAG.foot - 2.6} cy="4.6" rx="2.2" ry="1.3" transform={`rotate(-30 ${FLAG.foot - 2.6} 4.6)`} fill="#FFF" opacity=".9" />
      </g>
      <text x={isTurned ? FLAG.foot * 2 - 63 : 63} y={45 + size * 0.36} textAnchor="middle" fontSize={size} className="nl-flag-text">{text}</text>
    </svg>
  );
}
