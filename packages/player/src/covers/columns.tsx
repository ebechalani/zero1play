import { useLocale } from '@zero1/i18n';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const SHOWN: Record<string, { sign: string; rows: [string, string]; carried: string; result: string }> = {
  plus: { sign: 'M-4 0H4M0-4V4', rows: ['37', ' 5'], carried: '1', result: '2' },
  minus: { sign: 'M-4 0H4', rows: ['58', '26'], carried: '', result: '2' },
  times: { sign: 'M-3-3 3 3M3-3-3 3', rows: ['24', ' 3'], carried: '1', result: '2' },
};
const X = [47, 62];

const Paints = () => (
  <defs>
    <linearGradient id="clc-paper" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#FFFFFF" />
      <stop offset="1" stopColor="#FFF6E2" />
    </linearGradient>
    <linearGradient id="clc-pencil" x1="0" x2="1">
      <stop offset="0" stopColor="#FFD65C" />
      <stop offset="0.5" stopColor="#F9A91C" />
      <stop offset="1" stopColor="#C9620F" />
    </linearGradient>
    {([['blue', '#93B8FF', '#3B76F0', '#1B46B8'], ['coral', '#FFB3A9', '#FF6B6B', '#C93A56'], ['orange', '#FFD9A8', '#FF9640', '#D65E12']] as const).map(([id, light, base, deep]) => (
      <linearGradient key={id} id={`clc-${id}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={light} />
        <stop offset="0.5" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </linearGradient>
    ))}
  </defs>
);

/** A cube, or a rod of ten. */
const Block = ({ x, y, paint, isRod }: { x: number; y: number; paint: string; isRod?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect y="0.9" width={isRod ? 21 : 6.6} height="6.2" rx="1.7" fill="#5224B4" opacity="0.3" />
    <rect width={isRod ? 21 : 6.6} height="6.2" rx="1.7" fill={`url(#clc-${paint})`} />
    {isRod && <path d="M2.1 1V5.2M4.2 1V5.2M6.3 1V5.2M8.4 1V5.2M10.5 1V5.2M12.6 1V5.2M14.7 1V5.2M16.8 1V5.2M18.9 1V5.2" stroke="#1E2A5A" strokeWidth="0.5" opacity="0.4" />}
    <rect x="1.4" y="0.9" width={isRod ? 6 : 2.4} height="1.1" rx="0.55" fill="#fff" opacity="0.7" />
  </g>
);

function Sheet({ config }: CoverProps) {
  const { n } = useLocale();
  const { sign, rows, carried, result } = SHOWN[config.mode] ?? SHOWN.plus;
  const digit = (value: string, x: number, y: number, fill: string, size = 17) =>
    value.trim() && <text key={`${x}-${y}`} x={x} y={y} textAnchor="middle" fontFamily="var(--font-display)" fontWeight="600" fontSize={size} fill={fill}>{n(Number(value))}</text>;
  return (
    <Scene>
      <Paints />
      <g transform="rotate(-5 60 40)">
        <rect x="24" y="9" width="50" height="64" rx="5" fill="#47249E" opacity="0.28" transform="translate(1.5 3)" />
        <rect x="24" y="8.4" width="50" height="64" rx="5" fill="#D8CDB6" />
        <rect x="24" y="7" width="50" height="63.4" rx="5" fill="url(#clc-paper)" />
        <path d="M31.5 7V70.4M39 7V70.4M46.8 7V70.4M54.5 7V70.4M62 7V70.4M69.6 7V70.4M24 14H74M24 21.6H74M24 29.2H74M24 36.8H74M24 44.4H74M24 52H74M24 59.6H74M24 67.2H74" stroke="#C5D7F8" strokeWidth="0.6" />
        <rect x="54.3" y="8.6" width="15.4" height="60" rx="3" fill="#FFD94A" opacity="0.42" />
        {carried && digit(carried, X[0], 17.6, '#D9650F', 9)}
        {[...rows[0]].map((value, i) => digit(value, X[i], 33.4, '#2158D8'))}
        {[...rows[1]].map((value, i) => digit(value, X[i], 48.8, '#D63A55'))}
        <path d={sign} transform="translate(32.5 43)" stroke="#2F3C74" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M28 52H70" stroke="#2F3450" strokeWidth="1.8" strokeLinecap="round" />
        {digit(result, X[1], 66.4, '#41465E')}
        <rect x="40.4" y="54.2" width="13" height="13.6" rx="3" fill="#fff" stroke="#F59E0B" strokeWidth="1.8" />
      </g>
      <g transform="translate(50.4 65) rotate(-52)">
        <path d="M0 0 3.6 8H-3.6Z" fill="#F2C998" />
        <path d="M0 0 1.3 3H-1.3Z" fill="#3B4160" />
        <rect x="-3.6" y="7.6" width="7.2" height="24" fill="url(#clc-pencil)" />
        <path d="M-1.8 9.5V29" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
        <rect x="-3.9" y="31" width="7.8" height="3" fill="#B7C4E6" />
        <path d="M-3.6 34H3.6V36C3.6 38.4 2 39 0 39S-3.6 38.4-3.6 36Z" fill="url(#clc-coral)" />
      </g>
      <Block x={78} y={49} paint="blue" isRod />
      <Block x={78} y={41.6} paint="blue" isRod />
      <Block x={78} y={34.2} paint={config.mode === 'plus' ? 'orange' : 'blue'} isRod />
      {[0, 1, 2].map((i) => <Block key={i} x={78 + i * 7.6} y={56.4} paint={i === 2 ? 'coral' : 'blue'} />)}
    </Scene>
  );
}

const Cover = (props: CoverProps) => <Look x={56} width={78}><Sheet {...props} /></Look>;

export const cover: EngineCover = { icon: 'columns', Cover };
