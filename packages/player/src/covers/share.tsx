import type { CSSProperties, ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import { Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** Something in the drawing of 120 x 80, around a middle. It keeps its place when the edges are cut off. */
const At = ({ x, y, size, children }: { x: number; y: number; size: number; children: ReactNode }) => {
  const units = (value: number) => `${(value / 1.2).toFixed(2)}cqw`;
  const style: CSSProperties = { position: 'absolute', left: `calc(50% + ${units(x - 60 - size / 2)})`, top: `calc(50% + ${units(y - 40 - size / 2)})`, width: units(size), height: units(size) };
  return <span style={style}>{children}</span>;
};

/** Light, colour and shade. */
const PAINTS = {
  bear: ['#FFD9A0', '#E9A35A', '#B86C33'],
  panda: ['#FFFFFF', '#EEF2FF', '#A9B7E2'],
  frog: ['#C9F08D', '#6CCB58', '#2E9E5B'],
  wood: ['#FFE6BB', '#F3C17C', '#DD9F5A'],
  coral: ['#FFB3A9', '#FF7A76', '#D93E56'],
  teal: ['#7DE8DA', '#2CC7B6', '#0E8F86'],
  purple: ['#CDB8FF', '#8B5CF6', '#5B2CC4'],
  berry: ['#FFC9C1', '#FF6B6B', '#C9304E'],
} as const;
type Paint = keyof typeof PAINTS;
const fill = (paint: Paint) => `url(#shc-${paint})`;

const Paints = () => (
  <defs>
    {Object.entries(PAINTS).map(([name, [light, base, deep]]) => (
      <radialGradient key={name} id={`shc-${name}`} cx=".35" cy=".25" r=".85">
        <stop offset="0" stopColor={light} /><stop offset=".52" stopColor={base} /><stop offset="1" stopColor={deep} />
      </radialGradient>
    ))}
  </defs>
);

type Guest = 'bear' | 'panda' | 'frog';
const INK = '#1E2A5A';

/** A friend behind the table. `gaze` is where the eyes go, from -1 to 1. */
function Friend({ x, id, gaze = 0, hasHat = false }: { x: number; id: Guest; gaze?: number; hasHat?: boolean }) {
  const eyeY = id === 'frog' ? -10.5 : -4.5;
  return (
    <g transform={`translate(${x} 29)`}>
      <ellipse cy="15" rx="10" ry="10" fill={fill(id)} />
      {[-1, 1].map((side) => (id === 'frog' ? <circle key={side} cx={side * 6} cy="-10" r="4.800" fill={fill(id)} /> : <circle key={side} cx={side * 9} cy="-10" r="4.600" fill={id === 'panda' ? INK : fill(id)} />))}
      <ellipse cy="-1" rx="13" ry="11" fill={fill(id)} />
      <ellipse cx="-7" cy="-8" rx="3" ry="1.400" fill="#FFF" opacity=".65" transform="rotate(-34 -7 -8)" />
      {id === 'panda' && [-1, 1].map((side) => <ellipse key={side} cx={side * 5} cy="-3.600" rx="3.500" ry="4.100" fill={INK} transform={`rotate(${side * 24} ${side * 5} -3.600)`} />)}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * (id === 'frog' ? 6 : 5)} ${eyeY})`}>
          <circle r="2.800" fill="#FFFDF8" /><circle cx={gaze} cy=".700" r="1.700" fill={INK} /><circle cx={gaze - 0.6} cy="0" r=".600" fill="#FFF" />
        </g>
      ))}
      {[-1, 1].map((side) => <ellipse key={side} cx={side * 9} cy="2.600" rx="2.100" ry="1.400" fill="#FF7D94" opacity=".5" />)}
      {id !== 'frog' && <><ellipse cy="4" rx="5.600" ry="4" fill={id === 'bear' ? '#FFEBCB' : '#FFF'} /><ellipse cy="1.700" rx="1.900" ry="1.300" fill={INK} /></>}
      <path d={id === 'frog' ? 'M-4.500 1.500Q0 6 4.500 1.500' : 'M-2.400 4.200Q0 7 2.400 4.200'} fill="none" stroke={INK} strokeWidth="1.100" strokeLinecap="round" />
      {hasHat && <g transform="translate(1 -11) rotate(7)"><path d="M-5.500 1.500Q0-11 .4-11T5.500 1.500Q0 3.500-5.500 1.500Z" fill="#FF7DB2" /><path d="M-3.800-2.500Q0-.500 3.900-2.700L2.800-5Q0-3.500-2.700-5Z" fill="#FFE08A" /><circle cy="-11" r="2.200" fill="#FFC93F" /></g>}
    </g>
  );
}

const Plate = ({ x, paint }: { x: number; paint: Paint }) => (
  <g transform={`translate(${x} 53)`}>
    <ellipse cy="1.800" rx="15.500" ry="9" fill={PAINTS[paint][2]} /><ellipse rx="15.500" ry="9" fill={fill(paint)} /><ellipse cy=".400" rx="12.800" ry="6.900" fill="#FFF" />
    <ellipse cx="-9" cy="-6" rx="3" ry="1" fill="#FFF" opacity=".7" transform="rotate(-24 -9 -6)" />
  </g>
);

const Board = () => (
  <>
    <rect x="3" y="40" width="114" height="29" rx="8" fill="#C98A4B" /><rect x="3" y="39" width="114" height="26" rx="8" fill={fill('wood')} />
    <rect x="9" y="40.500" width="38" height="1.600" rx=".800" fill="#FFF" opacity=".6" />
  </>
);

const SEATS: readonly [x: number, id: Guest, paint: Paint][] = [[24, 'bear', 'teal'], [60, 'frog', 'coral'], [96, 'panda', 'purple']];

/** Two for each. At the birthday table there is one more for the frog, and where wishes are special it gets twice as many. */
function DealScene({ config, pictures: [thing], show }: CoverProps) {
  const wishes = config.levels?.[1]?.wishes;
  const [isBirthday, isHungry] = [wishes === 'birthday', wishes === 'all'];
  const things = SEATS.flatMap(([x, id]) => {
    const own = id !== 'frog' ? [] : isBirthday ? [[-7.5, 54], [7.5, 54], [0, 50.5]] : isHungry ? [[-8, 51], [8, 51], [-3.5, 55.5], [4, 54.5]] : [];
    return (own.length > 0 ? own : [[-5, 52.5], [5, 52.5]]).map(([dx, y]): [number, number] => [x + dx, y]);
  });
  return (
    <>
      <Scene>
        <Paints />
        {SEATS.map(([x, id], i) => <Friend key={id} x={x} id={id} gaze={isBirthday || isHungry ? 1 - i : 0} hasHat={isBirthday && id === 'frog'} />)}
        <Board />
        {SEATS.map(([x, , paint]) => <Plate key={x} x={x} paint={paint} />)}
        {isHungry && (
          <g transform="translate(76.5 34) scale(0.88)" direction="ltr">
            <rect x="-9" y="-6.500" width="20" height="15" rx="6" fill="#E66A1F" /><rect x="-9" y="-8" width="20" height="15" rx="6" fill="#FFF3E6" />
            <text x="1" y="3.200" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize="10" fill={INK}>×2</text>
          </g>
        )}
        {!thing && things.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="4" fill={fill('berry')} />)}
      </Scene>
      {thing && things.map(([x, y]) => <At key={`${x} ${y}`} x={x} y={y} size={11}>{show(thing)}</At>)}
    </>
  );
}

/** How many for each? */
function AskScene({ pictures: [thing], show }: CoverProps) {
  const { lang } = useLocale();
  const things = [0, 1, 2, 3, 4, 5].map((i): [number, number] => [40 + (i % 3) * 20 + (i > 2 ? 7 : -1), i > 2 ? 71 : 62.5]);
  return (
    <>
      <Scene>
        <Paints />
        <g transform="translate(0 -4)">
          {SEATS.map(([x, id]) => <Friend key={id} x={x} id={id} />)}
          <rect x="3" y="40" width="114" height="22" rx="8" fill="#C98A4B" /><rect x="3" y="39" width="114" height="19.500" rx="8" fill={fill('wood')} />
          {SEATS.map(([x, , paint]) => (
            <g key={x} transform="translate(0 -4)">
              <Plate x={x} paint={paint} />
              <circle cx={x} cy="54" r="6" fill="#E08A17" /><circle cx={x} cy="53" r="6" fill="#FFD04F" />
              <text x={x} y="56.300" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize="9.500" fill={INK}>{lang === 'ar' ? '؟' : '?'}</text>
            </g>
          ))}
        </g>
        <rect x="26" y="57.500" width="68" height="21" rx="7" fill="#0B6470" /><rect x="26" y="56" width="68" height="21" rx="7" fill={fill('teal')} /><rect x="28.500" y="58.300" width="63" height="16.400" rx="5" fill="#F2FCFA" />
        {!thing && things.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="3.300" fill={fill('berry')} />)}
      </Scene>
      {thing && things.map(([x, y]) => <At key={`${x} ${y}`} x={x} y={y - 0.5} size={8.6}>{show(thing)}</At>)}
    </>
  );
}

const Cover = (props: CoverProps) => (props.config.mode === 'how-many' ? <AskScene {...props} /> : <DealScene {...props} />);

export const cover: EngineCover = { icon: 'share', Cover };
