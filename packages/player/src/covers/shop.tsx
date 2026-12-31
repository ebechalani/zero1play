import type { CSSProperties, ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import { Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** Something in the drawing of 120 x 80, around a middle. It keeps its place when the edges are cut off. */
const At = ({ x, y, size, children }: { x: number; y: number; size: number; children: ReactNode }) => {
  const units = (value: number) => `${(value / 1.2).toFixed(2)}cqw`;
  const style: CSSProperties = {
    position: 'absolute',
    left: `calc(50% + ${units(x - 60 - size / 2)})`,
    top: `calc(50% + ${units(y - 40 - size / 2)})`,
    width: units(size),
    height: units(size),
  };
  return <span style={style}>{children}</span>;
};

/** Shade, colour and light. */
const PAINTS = {
  coral: ['#C23A54', '#FF7F7A', '#FFC9C1'],
  turquoise: ['#0E8076', '#35CCBA', '#B2F3EA'],
  yellow: ['#C9760F', '#FFC93F', '#FFEEB0'],
  silver: ['#7382B8', '#D3DCF3', '#FFFFFF'],
} as const;
type Paint = keyof typeof PAINTS;

const Digits = ({ size, y, children }: { size: number; y: number; children: string }) => (
  <text y={y} textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize={size} fill="#1E2A5A">{children}</text>
);

function Coin({ x, y, r = 10, paint, children }: { x: number; y: number; r?: number; paint: Paint; children: string }) {
  const [shade, base, light] = PAINTS[paint];
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 10})`}>
      <ellipse cx="1" cy="3" rx="10.2" ry="9.8" fill="#1E2A5A" opacity="0.22" />
      <circle r="10" cy="1.4" fill={shade} />
      <circle r="10" fill={base} />
      <path d="M-9 -1A9 9 0 0 1 3 -8.5" fill="none" stroke={light} strokeWidth="1.8" strokeLinecap="round" />
      <circle r="7" cy="0.3" fill={shade} opacity="0.45" />
      <circle r="6.9" cx="0.2" cy="0.6" fill="#FFFDF6" />
      <Digits size={children.length > 1 ? 8 : 10} y={children.length > 1 ? 3.5 : 4.2}>{children}</Digits>
    </g>
  );
}

const Note = ({ x, y, children }: { x: number; y: number; children: string }) => (
  <g transform={`translate(${x} ${y}) rotate(-7)`}>
    <rect x="-15" y="-8" width="32" height="20" rx="3.5" fill="#1E2A5A" opacity="0.2" />
    <rect x="-16" y="-9" width="32" height="20" rx="3.5" fill="#A8451A" />
    <rect x="-16" y="-10.5" width="32" height="20" rx="3.5" fill="#FFA556" />
    <rect x="-13.5" y="-8.3" width="27" height="15.6" rx="2" fill="none" stroke="#FFDCB8" strokeWidth="1" />
    <ellipse cy="-0.5" rx="9.5" ry="6.5" fill="#FFFDF6" />
    <Digits size={9.5} y={2.9}>{children}</Digits>
  </g>
);

const Tag = ({ x, y, children }: { x: number; y: number; children: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-9" y="-3.7" width="18.5" height="10" rx="3.6" fill="#1E2A5A" opacity="0.2" />
    <rect x="-9.5" y="-4.2" width="19" height="10" rx="3.6" fill="#C9760F" />
    <rect x="-9.5" y="-5" width="19" height="10" rx="3.6" fill="#FFD35C" />
    <circle cx="-6" r="1.4" fill="#FFFDF6" stroke="#C9760F" strokeWidth="0.6" />
    <g transform="translate(1.6 0)"><Digits size={8.5} y={3}>{children}</Digits></g>
  </g>
);

const FLAPS = 7;
/** A shop from the front: the wall, the board and a striped roof. */
const Stall = () => {
  const wide = 88 / FLAPS;
  return (
    <>
      <ellipse cx="60" cy="74.5" rx="52" ry="4.5" fill="#1E2A5A" opacity="0.2" />
      <rect x="20" y="14" width="80" height="50" fill="#FFF6DF" />
      <rect x="20" y="14" width="80" height="17" fill="#C5E7FB" />
      <rect x="20" y="22" width="80" height="6" fill="#1E2A5A" opacity="0.12" />
      <rect x="18" y="14" width="4" height="52" rx="2" fill="#B97B41" />
      <rect x="98" y="14" width="4" height="52" rx="2" fill="#B97B41" />
      <rect x="13" y="55" width="94" height="20" rx="4" fill="#8E5A34" />
      <rect x="13" y="53" width="94" height="20" rx="4" fill="#D89B58" />
      <rect x="13" y="53" width="94" height="5" rx="2.5" fill="#FFE3B4" />
      {Array.from({ length: FLAPS }, (_, i) => {
        const [a, b] = [16 + i * wide, 16 + (i + 1) * wide];
        const lean = (x: number) => 60 + (x - 60) * 0.92;
        return (
          <g key={i}>
            <path d={`M${lean(a)} 5H${lean(b)}L${b} 18A${wide / 2} 6 0 0 1 ${a} 18Z`} fill={i % 2 ? '#FFF6EA' : '#FF6B6B'} />
            <path d={`M${a} 18A${wide / 2} 6 0 0 0 ${b} 18L${b} 15.500A${wide / 2} 6 0 0 1 ${a} 15.500Z`} fill="#7A1F4E" opacity="0.18" />
          </g>
        );
      })}
      <rect x="24" y="6.6" width="24" height="1.8" rx="0.9" fill="#FFF" opacity="0.7" />
    </>
  );
};

/** An open purse with two golden Zeros. */
const Purse = ({ children }: { children: ReactNode }) => (
  <g transform="translate(60 60)">
    <rect x="-26" y="-11" width="54" height="28" rx="11" fill="#1E2A5A" opacity="0.2" />
    <rect x="-27" y="-11" width="54" height="27.5" rx="11" fill="#A92B55" />
    <rect x="-27" y="-13" width="54" height="27" rx="11" fill="#FF6B6B" />
    <rect x="-23.5" y="-9.5" width="47" height="20" rx="8" fill="#FFE6DC" />
    <circle cx="-3.2" cy="-13" r="3.6" fill="#E79A1B" /><circle cx="3.2" cy="-13" r="3.6" fill="#FFCF4D" />
    <circle cx="2" cy="-14.2" r="1" fill="#FFF" />
    {children}
  </g>
);

/** A shop with something nice on the counter, and the money for it. */
function Cover({ config, pictures, show }: CoverProps) {
  const { n } = useLocale();
  const [first, second = first] = pictures;
  if (config.mode === 'basket') {
    return (
      <>
        <Scene><Stall /></Scene>
        <At x={40} y={33} size={21}>{show(first)}</At>
        <At x={80} y={33} size={21}>{show(second)}</At>
        <Scene>
          <Tag x={36} y={46}>{n(3)}</Tag>
          <Tag x={84} y={46}>{n(8)}</Tag>
          <Purse>
            <Coin x={-13} y={0.5} r={7.5} paint="turquoise">{n(2)}</Coin>
            <Coin x={3} y={0.5} r={7.5} paint="turquoise">{n(2)}</Coin>
            <Coin x={17.5} y={0.5} r={6.5} paint="coral">{n(1)}</Coin>
          </Purse>
        </Scene>
      </>
    );
  }
  const isChange = config.mode === 'change';
  const hasCents = config.levels?.[1]?.cents === true;
  return (
    <>
      <Scene><Stall /></Scene>
      <At x={isChange ? 41 : 60} y={36} size={27}>{show(first)}</At>
      <Scene>
        <Tag x={isChange ? 42 : 60} y={51}>{n(isChange ? 7 : 8)}</Tag>
        {isChange && <Note x={78} y={42}>{n(10)}</Note>}
        {isChange ? (
          <>
            <Coin x={60} y={65} paint="turquoise">{n(2)}</Coin>
            <Coin x={81} y={65} r={9} paint="coral">{n(1)}</Coin>
          </>
        ) : (
          <>
            <Coin x={31} y={64} paint={hasCents ? 'silver' : 'yellow'}>{n(hasCents ? 1 : 5)}</Coin>
            <Coin x={56} y={67} r={9.5} paint={hasCents ? 'yellow' : 'turquoise'}>{n(hasCents ? 50 : 2)}</Coin>
            <Coin x={80} y={64} r={9} paint={hasCents ? 'yellow' : 'coral'}>{n(hasCents ? 20 : 1)}</Coin>
          </>
        )}
      </Scene>
    </>
  );
}

export const cover: EngineCover = { icon: 'shop', Cover };
