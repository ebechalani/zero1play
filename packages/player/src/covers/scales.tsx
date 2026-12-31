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
  coral: ['#B8324F', '#FF7F7A', '#FFD0C9'],
  yellow: ['#C9760F', '#FFC93F', '#FFF1BF'],
  purple: ['#5A2FBE', '#A37CFA', '#E6DBFF'],
  leaf: ['#1F8050', '#77D066', '#DDF5B4'],
  iron: ['#39488A', '#8698D2', '#D6E0FB'],
} as const;

/** A One with a Zero on top. `x` is its middle and `y` where it stands. */
function Weight({ x, y, size, paint, children }: { x: number; y: number; size: number; paint: keyof typeof PAINTS; children: string }) {
  const [shade, base, light] = PAINTS[paint];
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 20})`}>
      <circle cy="-17" r="3.6" fill={shade} />
      <circle cy="-17.6" r="3.4" fill={base} />
      <circle cx="-1.1" cy="-18.8" r="1" fill="#fff" />
      <rect x="-9" y="-15" width="18" height="15.5" rx="5" fill={shade} />
      <rect x="-9" y="-15.5" width="17.4" height="14.8" rx="5" fill={base} />
      <path d="M-7 -10a4 4 0 0 1 4-4h6" fill="none" stroke={light} strokeWidth="1.5" strokeLinecap="round" />
      <rect x="-6.5" y="-12.6" width="13" height="9.8" rx="3.4" fill="#FFFAEB" />
      <text y="-4.3" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize={children.length > 2 ? 6 : 9.5} fill="#1E2A5A">{children}</text>
    </g>
  );
}

const Parcel = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-12" y="-17" width="24" height="17" rx="3" fill="#D45A18" />
    <rect x="-12" y="-17" width="23" height="16" rx="3" fill="#FF9640" />
    <rect x="-14" y="-21" width="28" height="7" rx="2.5" fill="#FFB874" />
    <rect x="-2.6" y="-21" width="5.2" height="21" fill="#14B8A6" />
    <g fill="none" stroke="#0E9C8E" strokeWidth="2.2"><ellipse cx="-4" cy="-23.5" rx="3.6" ry="2.4" transform="rotate(18 -4 -23.5)" /><ellipse cx="4" cy="-23.5" rx="3.6" ry="2.4" transform="rotate(-18 4 -23.5)" /></g>
    <circle cy="-22" r="2" fill="#5FE0D0" />
    <rect x="-5.5" y="-12.5" width="11" height="10.5" rx="3" fill="#FFFAEB" />
    <text y="-4" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize="9.5" fill="#1E2A5A">?</text>
  </g>
);

const Bowl = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-2" y="8" width="4" height="6" rx="1.5" fill="#E5821A" />
    <path d="M-23 0H23C23 6 16 9.5 9 9.5H-9C-16 9.5 -23 6 -23 0Z" fill="#0B7F82" />
    <path d="M-23 0H20C19 5 12 8.3 5 8.3H-9C-16 8.3 -23 6 -23 0Z" fill="#2AC7B5" />
    <path d="M-19 3q2 2.5 5 3.3" fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
  </g>
);

/** A balance that leans a little: `tilt` pushes the right pan down. What lies on the pans stands between its two halves. */
function Balance({ tilt, children }: { tilt: number; children?: ReactNode }) {
  return (
    <Scene>
      <ellipse cx="61" cy="76.5" rx="27" ry="2.6" fill="#1E2A5A" opacity="0.18" />
      <path d="M56 56h8l7 15H49Z" fill="#14A596" />
      <rect x="35" y="69" width="50" height="7.5" rx="3.7" fill="#0B7A7C" />
      <rect x="35" y="68" width="50" height="7" rx="3.5" fill="#25C3B1" />
      <rect x="39" y="69.3" width="13" height="1.4" rx="0.7" fill="#fff" opacity="0.8" />
      {children}
      <path d={`M29 ${56 - tilt}L91 ${56 + tilt}`} stroke="#DB7413" strokeWidth="5" strokeLinecap="round" />
      <path d={`M29 ${55.4 - tilt}L91 ${55.4 + tilt}`} stroke="#FBBF24" strokeWidth="4" strokeLinecap="round" />
      <Bowl x={30} y={43 - tilt} />
      <Bowl x={90} y={43 + tilt} />
      <circle cx="60" cy="56" r="9.5" fill="#C93656" />
      <circle cx="59.7" cy="55.5" r="9.2" fill="#FF6B6B" />
      <circle cx="60" cy="56" r="6.8" fill="#F6F8FF" />
      <path d="M57.3 51.6A5.5 5.5 0 0 1 62.7 51.6L61.7 53.6A3.5 3.5 0 0 0 58.3 53.6Z" fill="#5CC45A" />
      <path d="M60 58.5V52" stroke="#1E2A5A" strokeWidth="1.7" strokeLinecap="round" transform={`rotate(${tilt * 7} 60 58)`} />
      <circle cx="60" cy="58.3" r="1.5" fill="#1E2A5A" />
    </Scene>
  );
}

/** One big thing against two small ones, two weights against one, or a parcel that nobody has weighed yet. */
function Cover({ config, pictures, show }: CoverProps) {
  const { n } = useLocale();
  if (config.mode === 'weigh') {
    return (
      <Balance tilt={-3}>
        <Parcel x={30} y={48} />
        <Weight x={82} y={41.5} size={18} paint="iron">{n(2)}</Weight>
        <Weight x={98} y={41.5} size={15} paint="yellow">{n(500)}</Weight>
      </Balance>
    );
  }
  if (config.mode === 'numbers') {
    return (
      <Balance tilt={0}>
        <Weight x={21} y={45} size={18} paint="coral">{n(5)}</Weight>
        <Weight x={39} y={45} size={16} paint="leaf">{n(3)}</Weight>
        <Weight x={90} y={45} size={23} paint="purple">{n(8)}</Weight>
      </Balance>
    );
  }
  const [one, other = one] = pictures;
  return (
    <>
      <At x={30} y={31} size={26}>{show(one)}</At>
      <At x={81} y={35.5} size={17}>{show(other)}</At>
      <At x={98} y={35.5} size={17}>{show(other)}</At>
      <Balance tilt={0} />
    </>
  );
}

export const cover: EngineCover = { icon: 'scales', Cover };
