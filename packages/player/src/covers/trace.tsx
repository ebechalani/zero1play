import { useLocale } from '@zero1/i18n';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** A sign that is half written: its strokes, and how much of them is painted, from 0 to 1. */
interface Figure {
  strokes: [path: string, painted: number][];
  /** Where the ball is. */
  ball: [number, number];
  /** Shadow, colour and light of the paint. */
  paint: [string, string, string];
}

const CORAL: Figure['paint'] = ['#A92B55', '#FF7A76', '#FFD0C9'];
const BLUE: Figure['paint'] = ['#1B46B8', '#3B7BF6', '#B9D1FF'];
const LEAF: Figure['paint'] = ['#2F8F49', '#68CC62', '#D2F5C2'];
const PURPLE: Figure['paint'] = ['#4B21AC', '#8E5FF5', '#DACBFF'];

const FIGURES: Record<string, Figure> = {
  small: { strokes: [['M75 34C71 27 64 24 57 24C46 24 38 32 38 43C38 54 46 61 57 61C67 61 75 54 75 43', 1], ['M75 24V61', 0.45]], ball: [75, 41], paint: CORAL },
  capitals: { strokes: [['M60 13L39 66', 1], ['M60 13L81 66', 0.62], ['M47 47H73', 0]], ball: [73, 46], paint: BLUE },
  arabic: { strokes: [['M90 26C95 45 88 50 60 50C32 50 25 45 30 26', 0.68], ['M60 67H60.01', 0]], ball: [44, 49.4], paint: LEAF },
  digits: { strokes: [['M42 21C47 14 53 12 60 12C70 12 77 17 77 25C77 34 69 38 59 38C71 38 80 43 80 52C80 62 71 68 60 68C51 68 44 65 39 58', 0.7]], ball: [79.6, 54], paint: PURPLE },
  'arabic-digits': { strokes: [['M36 16C35 30 47 33 50 19C51 32 65 33 66 17', 0], ['M36 16C40 38 42 50 42 67', 0]], ball: [36, 16], paint: PURPLE },
  shapes: { strokes: [['M60 11L68 30L88 32L73 46L78 66L60 55L42 66L47 46L32 32L52 30Z', 0.6]], ball: [57, 57], paint: CORAL },
};

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

function Cover({ config }: CoverProps) {
  const { lang, dir, n } = useLocale();
  if (config.mode === 'lines') return <Way isFromRight={dir === 'rtl'} />;
  const isArabicDigit = config.mode === 'digits' && n(3) === '٣';
  const { strokes, ball: [x, y], paint } = FIGURES[config.mode === 'letters' ? (lang === 'ar' ? 'arabic' : config.letterCase === 'capitals' ? 'capitals' : 'small') : isArabicDigit ? 'arabic-digits' : config.mode] ?? FIGURES.small;
  const [deep, base, light] = paint;
  return (
    <Look width={config.mode === 'letters' && lang === 'ar' ? 92 : 64}>
      <Scene>
        <defs>
          <linearGradient id="cv-trace-back" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="1" gradientTransform="scale(120 80)"><stop stopColor="#CDE6FF" /><stop offset="1" stopColor="#D9CCFF" /></linearGradient>
          <linearGradient id="cv-trace-sheet" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#FFFFFF" /><stop offset="1" stopColor="#F1EBFF" /></linearGradient>
          <Gold />
        </defs>
        <path d="M-20-30H140V110H-20Z" fill="url(#cv-trace-back)" />
        <rect x="13" y="6" width="94" height="72" rx="9" fill="#8D7CC4" />
        <rect x="13" y="3" width="94" height="72" rx="9" fill="url(#cv-trace-sheet)" />
        <g {...line}>
          {strokes.map(([d]) => <path key={d} d={d} stroke={light} strokeWidth="14" />)}
          {strokes.map(([d]) => <path key={d} d={d} stroke="#FFFFFF" strokeWidth="11.5" opacity=".72" transform="translate(.3 .5)" />)}
          {strokes.filter(([, painted]) => painted > 0).map(([d, painted]) => (
            <g key={d} strokeDasharray={`${painted} 2`}>
              <path d={d} pathLength="1" stroke={deep} strokeWidth="12.5" />
              <path d={d} pathLength="1" stroke={base} strokeWidth="10.6" transform="translate(-.4 -.7)" />
              <path d={d} pathLength="1" stroke={light} strokeWidth="1.7" opacity=".9" transform="translate(-2.2 -3)" />
            </g>
          ))}
        </g>
        <Ball x={x} y={y} r={9.5} />
      </Scene>
    </Look>
  );
}

const Gold = () => (
  <radialGradient id="cv-trace-gold" cx=".36" cy=".3" r=".78"><stop stopColor="#FFF0B8" /><stop offset=".42" stopColor="#FBBF24" /><stop offset="1" stopColor="#F08C1A" /></radialGradient>
);

const Ball = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 10})`}>
    <circle cy="1.3" r="10" fill="#C9620F" />
    <circle r="10" fill="url(#cv-trace-gold)" />
    <ellipse cx="-4" cy="-5.2" rx="2.7" ry="1.5" transform="rotate(-30 -4 -5.2)" fill="#FFFFFF" opacity=".85" />
    <g fill="#1E2A5A"><ellipse cx="-3.2" cy="-.2" rx="1.2" ry="1.7" /><ellipse cx="3.2" cy="-.2" rx="1.2" ry="1.7" /></g>
    <path d="M-2.2 2.9Q0 5.6 2.2 2.9" stroke="#1E2A5A" strokeWidth="1.1" {...line} />
  </g>
);

const ROAD = 'M20 58C34 58 34 22 50 22C66 22 60 58 78 58C92 58 90 32 100 27';
const ROAD_FROM_RIGHT = 'M100 58C86 58 86 22 70 22C54 22 60 58 42 58C28 58 30 32 20 27';

/** A ball rolls over the meadow to a flower, from the side where reading begins. */
function Way({ isFromRight }: { isFromRight: boolean }) {
  const road = isFromRight ? ROAD_FROM_RIGHT : ROAD;
  const x = (left: number) => (isFromRight ? 120 - left : left);
  return (
    <Look x={x(62)} width={102}>
      <Scene>
        <defs>
          <linearGradient id="cv-trace-meadow" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="1" gradientTransform="scale(120 80)"><stop stopColor="#D9F7BE" /><stop offset="1" stopColor="#8FD67C" /></linearGradient>
          <Gold />
        </defs>
        <path d="M-20-40H140V120H-20Z" fill="url(#cv-trace-meadow)" />
        <g {...line}>
          <path d={road} stroke="#D9F7C0" strokeWidth="19" transform="translate(.5 1.2)" />
          <path d={road} stroke="#D9AE6E" strokeWidth="16" />
          <path d={road} stroke="#FFF3D6" strokeWidth="14" transform="translate(.3 .8)" />
          <path d={road} stroke="#E9CC98" strokeWidth="1.4" strokeDasharray="4 5" />
          <g strokeDasharray=".34 2">
            <path d={road} pathLength="1" stroke="#F08C1A" strokeWidth="9.4" />
            <path d={road} pathLength="1" stroke="#FBBF24" strokeWidth="8" transform="translate(-.3 -.5)" />
            <path d={road} pathLength="1" stroke="#FFF0B8" strokeWidth="1.4" transform="translate(-1.6 -2.2)" />
          </g>
          <path d={`M${x(100)} 30V42`} stroke="#3FA955" strokeWidth="3" />
          <path transform={isFromRight ? 'translate(120 0) scale(-1 1)' : undefined} d="M32 72Q31 67 29 65M35 72V63M38 72Q39 67 42 66M76 24Q75 19 73 17M79 24V15M82 24Q83 19 86 18" stroke="#3FA955" strokeWidth="2.4" />
        </g>
        <g transform={`translate(${x(100)} 24)`}>
          <g fill="#C04F9A" transform="translate(0 1.3)">{[0, 60, 120, 180, 240, 300].map((turn) => <circle key={turn} cy="-7" r="5.4" transform={`rotate(${turn})`} />)}</g>
          <g fill="#FF9AC4">{[0, 60, 120, 180, 240, 300].map((turn) => <circle key={turn} cy="-7" r="5.2" transform={`rotate(${turn})`} />)}</g>
          <circle r="5.2" fill="url(#cv-trace-gold)" />
        </g>
        <Ball x={x(50)} y={22} r={10.5} />
      </Scene>
    </Look>
  );
}

export const cover: EngineCover = { icon: 'trace', Cover };
