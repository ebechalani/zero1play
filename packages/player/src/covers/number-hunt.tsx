import type { CSSProperties, ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import { CAN } from '@zero1/engines/number-hunt/drawings.ts';
import { useLocale } from '@zero1/i18n';
import { Scene, type CoverProps, type EngineCover } from './parts.tsx';

type Part = number | string;

/** Numbers and signs, one beside the other from left to right in every language. */
function Written({ parts, size }: { parts: readonly Part[]; size: number }) {
  const { n } = useLocale();
  const widths = parts.map((part) => (typeof part === 'number' ? String(part).length * 0.6 : 0.78) * size);
  const all = widths.reduce((sum, width) => sum + width, 0);
  return parts.map((part, i) => (
    <text
      key={i}
      x={widths.slice(0, i).reduce((sum, width) => sum + width, 0) + widths[i] / 2 - all / 2}
      y={size * 0.35}
      textAnchor="middle"
      fontFamily="var(--font-display)"
      fontWeight="600"
      fontSize={size}
      fill={typeof part === 'number' ? '#1E2A5A' : '#6938D9'}
    >
      {typeof part === 'number' ? n(part) : part}
    </text>
  ));
}

const Stone = ({ x, y, parts }: { x: number; y: number; parts: readonly Part[] }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-14.6" y="-8" width="29.2" height="21" rx="9" fill="#0E5B4E" opacity=".3" />
    <rect x="-14" y="-8.5" width="28" height="20" rx="8.6" fill="#B58F6E" />
    <rect x="-14" y="-10.5" width="28" height="20" rx="8.6" fill="url(#nhc-stone)" />
    <ellipse cx="-7.6" cy="-7" rx="3" ry="1.1" fill="#FFF" transform="rotate(-20 -7.6 -7)" />
    <g transform="translate(0 -.6)"><Written parts={parts} size={10} /></g>
  </g>
);

/** Petals around a wide middle. */
function Flower({ paint, children }: { paint: 'coral' | 'pink'; children: ReactNode }) {
  const ring = (turn: number, fill: string, dy = 0) =>
    Array.from({ length: 13 }, (_, i) => {
      const angle = ((i + turn) / 13) * 2 * Math.PI;
      return <circle key={`${turn}${i}`} cx={Math.cos(angle) * 21} cy={Math.sin(angle) * 16 + dy} r="6.9" fill={fill} />;
    });
  return (
    <>
      <ellipse cy="5" rx="28" ry="22" fill="#0E5B4E" opacity=".3" />
      {ring(0.5, paint === 'coral' ? '#D93A58' : '#D9508F', 1.4)}
      {ring(0, `url(#nhc-${paint})`)}
      <rect x="-19.5" y="-13" width="39" height="28" rx="12.5" fill="#E9A32B" />
      <rect x="-19.5" y="-14.6" width="39" height="28" rx="12.5" fill="url(#nhc-heart)" />
      <ellipse cx="-11" cy="-9.6" rx="4" ry="1.5" fill="#FFF" opacity=".9" transform="rotate(-22 -11 -9.6)" />
      {children}
    </>
  );
}

const Face = () => (
  <g transform="translate(0 -1)">
    {[-6, 6].map((x) => <ellipse key={x} cx={x} cy="-2" rx="2.3" ry="3.1" fill="#1E2A5A" />)}
    {[-6.7, 5.3].map((x) => <circle key={x} cx={x} cy="-3.2" r=".9" fill="#FFF" />)}
    <path d="M-4 4Q0 8 4 4" fill="none" stroke="#1E2A5A" strokeWidth="1.9" strokeLinecap="round" />
  </g>
);

/** The rule in the flower, and what stands on the four stones around it. */
const RULES: Record<string, { rule: readonly Part[]; stones: readonly (readonly Part[])[] }> = {
  equal: { rule: ['=', 8], stones: [[5, '+', 3], [6, '+', 1], [2, '+', 6], [4, '+', 4]] },
  'not-equal': { rule: ['≠', 8], stones: [[5, '+', 3], [9, '−', 2], [2, '+', 6], [4, '+', 4]] },
  multiples: { rule: ['×', 3], stones: [[12], [7], [9], [21]] },
  factors: { rule: [24, '÷'], stones: [[6], [5], [3], [8]] },
  primes: { rule: [], stones: [[7], [9], [11], [5]] },
};

const CAN_PLACE: CSSProperties = { position: 'absolute', left: 'calc(50% + 24cqw)', top: 'calc(50% - 33cqw)', width: '27cqw' };

function Cover({ config }: CoverProps) {
  const { rule, stones } = RULES[config.rule] ?? RULES.equal;
  return (
    <>
      <Scene>
        <defs>
          {(
            [
              ['stone', '#FFFFFF', '#FBF4E8', '#DCC6A9'],
              ['heart', '#FFFDF0', '#FFF0B8', '#FFCF56'],
              ['coral', '#FFC2B8', '#FF6B6B', '#D93A58'],
              ['pink', '#FFD8E8', '#FF8FBC', '#D9508F'],
              ['lawn', '#A8E07C', '#6FCB62', '#3FAE66'],
              ['wood', '#FFE9C2', '#F2C078', '#D08F4C'],
            ] as const
          ).map(([id, light, base, deep]) => (
            <radialGradient key={id} id={`nhc-${id}`} cx=".32" cy=".22" r=".95">
              <stop offset="0" stopColor={light} />
              <stop offset=".5" stopColor={base} />
              <stop offset="1" stopColor={deep} />
            </radialGradient>
          ))}
        </defs>
        <rect x="7" y="11" width="106" height="64" rx="14" fill="#1E2A5A" opacity=".2" />
        <rect x="7" y="9.5" width="106" height="63" rx="14" fill="#B0743C" />
        <rect x="7" y="7" width="106" height="63" rx="14" fill="url(#nhc-wood)" />
        <rect x="10.5" y="10.5" width="99" height="56" rx="11" fill="url(#nhc-lawn)" />
        <rect x="43" y="10.5" width="34" height="56" fill="#FFF" opacity=".12" />
        <Stone x={27} y={24} parts={stones[0]} />
        <Stone x={93} y={24} parts={stones[1]} />
        <Stone x={27} y={52} parts={stones[2]} />
        <Stone x={93} y={52} parts={stones[3]} />
        <g transform="translate(60 40)">
          <Flower paint={config.rule === 'not-equal' ? 'coral' : 'pink'}>{rule.length > 0 ? <g transform="translate(0 -.8)"><Written parts={rule} size={17} /></g> : <Face />}</Flower>
        </g>
      </Scene>
      <span style={CAN_PLACE}><Drawing svg={CAN} style={{ width: '100%' }} /></span>
    </>
  );
}

export const cover: EngineCover = { icon: 'number-hunt', Cover };
