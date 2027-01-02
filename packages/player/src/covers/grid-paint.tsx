import type { ReactNode } from 'react';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** Light, base and deep. */
const COLOURS: Record<string, [string, string, string]> = {
  r: ['#ffaca2', '#fb6467', '#c93a56'],
  y: ['#ffe899', '#fdc62f', '#e2850f'],
  b: ['#8db4ff', '#3d74f0', '#1f4cc4'],
  g: ['#b4ea86', '#5cc45a', '#2e9e5b'],
  p: ['#cbb5ff', '#9166f7', '#6938d9'],
  t: ['#8af0e2', '#22c3b1', '#0e8f86'],
  k: ['#ffd3e5', '#ff97c1', '#d94f8d'],
};

const Colours = () => (
  <defs>
    {Object.entries(COLOURS).map(([id, [light, base, deep]]) => (
      <linearGradient key={id} id={`gpc-${id}`} x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stopColor={light} />
        <stop offset="0.45" stopColor={base} />
        <stop offset="0.8" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </linearGradient>
    ))}
    <linearGradient id="gpc-frame" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#ffe3ae" />
      <stop offset="1" stopColor="#e5a655" />
    </linearGradient>
    <linearGradient id="gpc-mirror" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#cdb8ff" />
      <stop offset="0.5" stopColor="#8b5cf6" />
      <stop offset="1" stopColor="#6938d9" />
    </linearGradient>
  </defs>
);

function Tray({ x, y, width, height, isFrame = false }: { x: number; y: number; width: number; height: number; isFrame?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect y="4" width={width} height={height} rx="6" fill="#1e2a5a" opacity="0.16" />
      <rect y="1.8" width={width} height={height} rx="6" fill={isFrame ? '#c07f3f' : '#a9b7e2'} />
      <rect width={width} height={height} rx="6" fill={isFrame ? 'url(#gpc-frame)' : '#fff'} />
      <rect x="1.8" y="1.8" width={width - 3.6} height={height - 3.6} rx="4.6" fill={isFrame ? '#fffaf0' : '#f1f5ff'} />
    </g>
  );
}

/** Dabs of paint, written as letters. A dot is an empty square. */
const Dabs = ({ x, y, side, rows, hollow = '#d5dff8' }: { x: number; y: number; side: number; rows: string[]; hollow?: string }) =>
  rows.flatMap((row, j) =>
    [...row].map((letter, i) => (
      <g key={`${i} ${j}`} transform={`translate(${x + i * side} ${y + j * side}) scale(${side / 10})`}>
        <rect x="0.7" y="0.7" width="8.6" height="8.6" rx="2.5" fill={hollow} />
        {letter !== '.' && (
          <>
            <rect x="0.4" y="0.9" width="9.2" height="9" rx="2.5" fill={COLOURS[letter]![2]} />
            <rect x="0.4" y="0.2" width="9.2" height="9" rx="2.5" fill={`url(#gpc-${letter})`} />
            <path d="M2 3.4Q2.2 2 3.8 1.9" stroke="#fff" strokeWidth="0.8" strokeLinecap="round" fill="none" opacity="0.8" />
          </>
        )}
      </g>
    )),
  );

const Brush = ({ x, y, paint }: { x: number; y: number; paint: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M9 -10L24 -27" stroke="#c98a4b" strokeWidth="5" strokeLinecap="round" />
    <path d="M8.6 -10.8L23.3 -27.3" stroke="#ffe9c2" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M6.5 -7.2L10 -11.2" stroke="#8593c4" strokeWidth="6.6" />
    <path d="M5.6 -7.6L9 -11.5" stroke="#e3eafb" strokeWidth="2.2" />
    <path d="M2.8 -8.8L8.8 -3.6C7 0.6 2 2.4 -2.6 1.8C-0.6 -0.4 -0.7 -5.4 2.8 -8.8Z" fill={`url(#gpc-${paint})`} />
  </g>
);

const HEART = ['r.r', 'rrr', '.r.'];

const Free = () => (
  <>
    <Tray x={24} y={11} width={72} height={56} />
    <Dabs x={28} y={15} side={16} rows={['ryg.', 'ygb.', 'gbp.']} />
    <Brush x={82} y={38} paint="p" />
  </>
);
const Copy = () => (
  <>
    <Tray x={13} y={20} width={42} height={42} isFrame />
    <Dabs x={17} y={24} side={11.3} rows={HEART} hollow="#eadfca" />
    <Tray x={62} y={17} width={48} height={48} />
    <Dabs x={66} y={21} side={13.3} rows={['r.r', 'rr.', '...']} />
    <Brush x={99} y={43} paint="r" />
  </>
);
/** Bigger pictures, for those who have become good at it. */
const Pictures = () => (
  <>
    <Tray x={11} y={18} width={45} height={45} isFrame />
    <Dabs x={14.8} y={21.8} side={6.25} rows={['..rr..', '.rrrr.', '.tyyt.', '.tttt.', 'rttttr', '..yy..']} hollow="#eadfca" />
    <Tray x={61} y={15} width={51} height={51} />
    <Dabs x={65} y={19} side={7.2} rows={['..rr..', '.rrrr.', '.tyyt.', '.tt...', '......', '......']} />
    <Brush x={93} y={46} paint="t" />
  </>
);
const Mirror = () => (
  <>
    <Tray x={23} y={11} width={74} height={58} />
    <rect x="60" y="12.8" width="35.2" height="54.4" rx="4.6" fill="#bfeef2" />
    <path d="M70 12.8H76L63 67.2H60V54Z" fill="#fff" opacity="0.6" />
    <Dabs x={27.5} y={14.5} side={10} rows={['pp.', 'pkb', 'ppb', '.kb', 'pp.']} />
    <Dabs x={62.5} y={14.5} side={10} rows={['.pp', 'bkp', 'b..', '...', '...']} hollow="#e3f8fa" />
    <rect x="58.2" y="6" width="3.6" height="68" rx="1.8" fill="url(#gpc-mirror)" />
    {[7, 73].map((y) => <circle key={y} cx="60" cy={y} r="3.6" fill="url(#gpc-p)" />)}
    <Brush x={86} y={42} paint="p" />
  </>
);
/** Big tiles: a little house under a round sun. */
const Mosaic = () => (
  <>
    <Tray x={25} y={10} width={70} height={60} isFrame />
    <g transform="translate(31 15)" strokeWidth="3" strokeLinejoin="round">
      {[[0, 0], [20, 0], [40, 0], [0, 25.5], [20, 25.5], [40, 25.5]].map(([x, y]) => <rect key={`${x} ${y}`} x={x} y={y} width="18.5" height="24" rx="3" fill="#f3ead8" />)}
      {([['r', 'M9.2 4L17 22H1.4Z'], ['y', 'M1.5 28H17V47.5H1.5Z'], ['b', 'M21.5 47.5V38A7.8 7.8 0 0 1 37 38V47.5Z'], ['k', 'M21.5 22A7.8 7.8 0 0 1 37 22Z'], ['g', 'M57 4V22H41.5Z'], ['t', 'M41.5 28H57V47.5H41.5Z']] as const).map(([paint, path]) => (
        <g key={paint}>
          <path d={path} transform="translate(0 1.3)" fill={COLOURS[paint]![2]} stroke={COLOURS[paint]![2]} />
          <path d={path} fill={`url(#gpc-${paint})`} stroke={`url(#gpc-${paint})`} />
        </g>
      ))}
    </g>
  </>
);

const DRAWINGS: Record<string, () => ReactNode> = { free: Free, copy: Copy, pictures: Pictures, mirror: Mirror, mosaic: Mosaic };

/** What the round window of an island shows of each. */
const LOOKS = new Map<() => ReactNode, { x: number; width: number }>([[Free, { x: 64, width: 84 }], [Copy, { x: 62, width: 104 }], [Pictures, { x: 62, width: 106 }], [Mirror, { x: 60, width: 84 }], [Mosaic, { x: 60, width: 80 }]]);

function Cover({ config }: CoverProps) {
  const { mode, motifs } = config as { mode?: string; motifs?: string };
  const Drawing = DRAWINGS[mode === 'copy' && motifs === 'pictures' ? motifs : (mode ?? 'copy')] ?? Copy;
  return (
    <Look {...LOOKS.get(Drawing)}>
      <Scene>
        <Colours />
        <Drawing />
      </Scene>
    </Look>
  );
}

export const cover: EngineCover = { icon: 'grid-paint', Cover };
