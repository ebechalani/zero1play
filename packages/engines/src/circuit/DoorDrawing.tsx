// A logic gate as a friendly door. Its sign shows every pair of signals that opens it: the upper
// token is the upper cable, the lower one the lower cable. A bar is "on", a ring is "off".
import type { CSSProperties } from 'react';
import { FitText } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { passes, type Gate } from './gates.ts';
import { DOOR } from './machine.ts';
import { DOORS } from './strings.ts';

/** From light to shade. */
const PAINT: Record<Gate, [string, string, string]> = {
  and: ['#93B8FF', '#2F6BF0', '#1B46B8'],
  or: ['#B7E77B', '#5CC45A', '#2E9E5B'],
  not: ['#FFB3A9', '#FF6B6B', '#C93A5C'],
  xor: ['#CDB8FF', '#8B5CF6', '#6938D9'],
  nand: ['#FFD0A1', '#FF9640', '#D95A17'],
};

export const DoorPaints = () => (
  <svg width="0" height="0" className="ci-paints" aria-hidden="true">
    <defs>
      {Object.entries(PAINT).map(([gate, colors]) => (
        <linearGradient key={gate} id={`ci-door-${gate}`} x1="0" y1="0" x2="1" y2="0.6">
          {colors.map((color, i) => (
            <stop key={color} offset={i / 2} stopColor={color} />
          ))}
        </linearGradient>
      ))}
      <linearGradient id="ci-stone" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="0.5" stopColor="#D5DEF7" />
        <stop offset="1" stopColor="#93A2D3" />
      </linearGradient>
      <radialGradient id="ci-inside" cx="0.5" cy="0.6" r="0.7">
        <stop offset="0" stopColor="#FFFBE2" />
        <stop offset="0.6" stopColor="#FFD85A" />
        <stop offset="1" stopColor="#F59B1C" />
      </radialGradient>
      <clipPath id="ci-arch">
        <path d="M25 172V106A40 40 0 0 1 105 106V172Z" />
      </clipPath>
    </defs>
  </svg>
);

/** One signal: a yellow One when there is current, a grey Zero when there is none. */
export const Token = ({ isOn, x = 0, y = 0, size = 1 }: { isOn: boolean; x?: number; y?: number; size?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    {isOn ? (
      <>
        <rect x="-3.8" y="-7.8" width="7.6" height="16.6" rx="3.8" fill="#E07C12" />
        <rect x="-3.8" y="-8.5" width="7.6" height="16" rx="3.8" fill="#FBBF24" />
        <rect x="-2" y="-6.5" width="2.2" height="7" rx="1.1" fill="#fff" opacity="0.8" />
      </>
    ) : (
      <circle r="6" fill="none" stroke="#7F8EC6" strokeWidth="3.6" />
    )}
  </g>
);

const LEAF = 'M25 172V106A40 40 0 0 1 105 106V172Z';

interface DoorDrawingProps {
  /** Null: the frame waits for a door. */
  gate: Gate | null;
  isOpen?: boolean;
  /** Which signals come in, for the glow at the sign. */
  signals?: readonly boolean[] | null;
}

export function DoorDrawing({ gate, isOpen = false, signals = null }: DoorDrawingProps) {
  const { t } = useLocale();
  const pairs = gate ? passes(gate) : [];
  const [wide, apart] = [27, 34];
  const sign = pairs.length * apart + 24;
  const isNow = (pair: readonly boolean[]) => signals !== null && pair.length === signals.length && pair.every((on, i) => on === signals[i]);
  return (
    <span className="ci-door" data-open={isOpen || undefined}>
      <svg viewBox={`0 0 ${DOOR.width} ${DOOR.height}`} aria-hidden="true">
        {/* The frame, and the light behind the leaf. */}
        <path d="M13 176V106A52 52 0 0 1 117 106V176Q117 181 112 181H18Q13 181 13 176Z" fill="#6C7BB4" transform="translate(0 3)" />
        <path d="M13 176V106A52 52 0 0 1 117 106V176Q117 181 112 181H18Q13 181 13 176Z" fill="url(#ci-stone)" />
        <path d={LEAF} fill="#1E2A5A" />
        <path d={LEAF} fill="url(#ci-inside)" className="ci-shine" />
        {gate && (
          <g clipPath="url(#ci-arch)">
            <g className="ci-leaf">
              <path d={LEAF} fill={`url(#ci-door-${gate})`} />
              <path d="M32 112A33 33 0 0 1 58 76" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.65" />
              {[52, 78].map((x) => (
                <g key={x}>
                  <ellipse cx={x} cy="116" rx="9.5" ry="11.5" fill="#fff" />
                  <ellipse cx={x} cy="117.5" rx="5" ry="6.5" fill="#1E2A5A" />
                  <circle cx={x - 1.8} cy="114.5" r="2" fill="#fff" />
                </g>
              ))}
              <path d="M56 138q9 8 18 0" fill="none" stroke="#1E2A5A" strokeWidth="3.8" strokeLinecap="round" />
              <circle cx="94" cy="146" r="5.5" fill="#E07C12" />
              <circle cx="93.5" cy="145" r="5.5" fill="#FFE08A" />
            </g>
          </g>
        )}
        {gate ? (
          <g>
            <rect x={65 - sign / 2} y="5" width={sign} height="50" rx="17" fill="#8593C4" />
            <rect x={65 - sign / 2} y="1" width={sign} height="50" rx="17" fill="#fff" />
            {pairs.map((pair, i) => {
              const x = 65 + (i - (pairs.length - 1) / 2) * apart;
              return (
                <g key={i}>
                  <rect x={x - wide / 2} y="5" width={wide} height="42" rx={wide / 2} fill={isNow(pair) ? '#FFE08A' : '#E4EBFC'} />
                  {pair.map((isOn, k) => (
                    <Token key={k} isOn={isOn} x={x} y={pair.length === 1 ? 26 : 16.5 + k * 19} size={pair.length === 1 ? 1.3 : 1} />
                  ))}
                </g>
              );
            })}
          </g>
        ) : (
          <path d="M54 104q0 -13 12 -13t12 12q0 8 -8 11t-5 9M65 138v0.1" fill="none" stroke="#FFE08A" strokeWidth="8" strokeLinecap="round" />
        )}
      </svg>
      {gate && <FitText className="ci-door-name" style={{ '--door': PAINT[gate][2] } as CSSProperties}>{t(DOORS[gate])}</FitText>}
    </span>
  );
}
