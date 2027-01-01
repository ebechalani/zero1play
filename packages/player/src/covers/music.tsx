import type { ReactNode } from 'react';
import { Asking, Look, Scene, type EngineCover } from './parts.tsx';

/** Light, middle, dark side: one for each note, as on the keys and the bars of the game. */
const PAINTS = [
  ['#FF9A92', '#FF6B6B', '#C93A52'],
  ['#FFC38A', '#FF8A3D', '#D9601A'],
  ['#FFE08A', '#FBBF24', '#E07A16'],
  ['#A5E58F', '#5CC45A', '#2E8E4E'],
  ['#7FE6D6', '#14B8A6', '#0B7C78'],
  ['#7FA8FF', '#2563EB', '#1B3FA0'],
  ['#C0A2FF', '#8B5CF6', '#5B2CC4'],
  ['#FFC2DD', '#FF8FC2', '#D95A98'],
] as const;
const INK = '#1E2A5A';

const Shadow = ({ width = 48 }: { width?: number }) => <ellipse cx="60" cy="74" rx={width} ry="5" fill={INK} opacity=".25" />;

/** A black note with its stem, whose head is at 0, 0. */
const Note = ({ x, y, size = 1, paint, flag = false }: { x: number; y: number; size?: number; paint: readonly [string, string, string]; flag?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d={flag ? 'M5.6-1V-24c1 7 10 7 6.5 17' : 'M5.6-1V-24'} fill="none" stroke={paint[2]} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <ellipse rx="7" ry="5.2" transform="rotate(-20)" fill={paint[1]} stroke={paint[2]} strokeWidth="1" />
    <ellipse cx="-2.5" cy="-1.6" rx="2.2" ry="1.2" transform="rotate(-30 -2.5 -1.6)" fill="#fff" opacity=".85" />
  </g>
);

const Xylophone = () => (
  <>
    <Shadow width={52} />
    <g strokeLinecap="round" transform="translate(0 3)">
      <path d="M13 27 107 34M13 57 107 48" stroke="#8E5A34" strokeWidth="7" transform="translate(0 2)" />
      <path d="M13 27 107 34M13 57 107 48" stroke="#E3A765" strokeWidth="6" />
      {[0, 2, 3, 4, 5, 7].map((note, index) => {
        const [light, base, deep] = PAINTS[note]!;
        const [x, half] = [21 + index * 15.6, 26 - index * 2.4];
        return (
          <g key={note} strokeWidth="13">
            <path d={`M${x} ${42 - half + 8.5}V${42 + half - 3.5}`} stroke={deep} />
            <path d={`M${x} ${42 - half + 6}V${42 + half - 7}`} stroke={base} />
            <path d={`M${x - 3.5} ${42 - half + 6}V${42 - half + 16}`} stroke={light} strokeWidth="2.6" />
            <circle cx={x} cy={42 - half + 5} r="1.6" fill="#fff" opacity=".85" />
            <circle cx={x} cy={42 + half - 6} r="1.6" fill="#fff" opacity=".85" />
          </g>
        );
      })}
      <path d="M69 42 92 70" stroke="#8E5A34" strokeWidth="4.5" />
      <path d="M68.5 41 91 69" stroke="#F2C078" strokeWidth="3" />
      <circle cx="67" cy="39.5" r="8" fill="#C93A52" />
      <circle cx="66.5" cy="38.7" r="7.2" fill="#FF6B6B" />
      <circle cx="64" cy="36" r="2" fill="#fff" opacity=".9" />
    </g>
  </>
);

const Piano = () => (
  <>
    <Shadow width={50} />
    <rect x="9" y="25" width="102" height="49" rx="10" fill="#47249E" />
    <rect x="9" y="22" width="102" height="49" rx="10" fill="#8B5CF6" />
    <rect x="16" y="25" width="26" height="2.8" rx="1.4" fill="#fff" opacity=".7" />
    {PAINTS.slice(0, 7).map(([light, base, deep], index) => (
      <g key={base} transform={`translate(${14 + index * 13.2} ${index === 2 ? 2 : 0})`}>
        <path d="M.6 32h12v32a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4Z" fill={deep} />
        <path d="M.6 32h12v28.5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4Z" fill={base} />
        <path d="M3 34v22" stroke={light} strokeWidth="2" strokeLinecap="round" />
      </g>
    ))}
    {[1, 2, 4, 5, 6].map((at) => (
      <path key={at} d={`M${14 + at * 13.2 - 3.8} 32h7.8v15a2.5 2.5 0 0 1-2.5 2.5h-2.8a2.5 2.5 0 0 1-2.5-2.5Z`} fill={INK} />
    ))}
    <rect x="12" y="30" width="96" height="3.2" rx="1.6" fill="#E0455A" />
    <Note x={50} y={18} size={0.62} paint={PAINTS[2]} />
    <Note x={68} y={13.5} size={0.5} paint={PAINTS[4]} flag />
  </>
);

/** White paper with five lines. */
const Paper = ({ children }: { children: ReactNode }) => (
  <>
    <Shadow />
    <g transform="rotate(-3 60 40)">
      <rect x="11" y="10" width="98" height="62" rx="9" fill="#B9C6EC" />
      <rect x="11" y="7" width="98" height="62" rx="9" fill="#fff" />
      <path d={[24, 32, 40, 48, 56].map((y) => `M18 ${y}h84`).join('')} stroke="#8FA0D3" strokeWidth="1.2" strokeLinecap="round" />
      {children}
    </g>
  </>
);

const Names = () => (
  <Paper>
    <Note x={33} y={48} paint={PAINTS[4]} />
    <Note x={56} y={44} paint={PAINTS[6]} />
    <circle cx="83" cy="42" r="16" fill="#D9601A" />
    <circle cx="83" cy="40" r="16" fill="#FBBF24" />
    <Asking x={83}>
      <path d="M77.5 35.5c.5-7 11.5-7 11.5 0 0 4.5-5.7 4.5-5.7 9M83.3 50.5h.01" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
    </Asking>
  </Paper>
);

const Read = () => (
  <Paper>
    <Note x={29} y={56} paint={PAINTS[0]} />
    <Note x={49} y={48} paint={PAINTS[2]} />
    <Note x={69} y={40} paint={PAINTS[4]} />
    <Note x={89} y={48} paint={PAINTS[2]} flag />
  </Paper>
);

const Drum = () => (
  <>
    <Shadow width={38} />
    <path d="M28 34v25c0 9 14 16 32 16s32-7 32-16V34Z" fill="#A92B55" />
    <path d="M28 34v22c0 9 14 16 32 16s32-7 32-16V34Z" fill="#FF6B6B" />
    <path d="m30 46 11 22 12-19 7 23 8-23 11 19 11-22" fill="none" stroke="#FFF4DC" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
    <path d="M26 32v6c0 9 15 15 34 15s34-6 34-15v-6Z" fill="#E07A16" />
    <ellipse cx="60" cy="32" rx="34" ry="14.5" fill="#FBBF24" />
    <ellipse cx="60" cy="32" rx="28.5" ry="11" fill="#FFF4DC" />
    <ellipse cx="54" cy="33" rx="13" ry="4.5" fill="none" stroke="#FBBF24" strokeWidth="1.6" />
    <ellipse cx="54" cy="33" rx="6" ry="2" fill="none" stroke="#FBBF24" strokeWidth="1.6" />
    <path d="M54 31 34 7M76 21 98 6" stroke="#8E5A34" strokeWidth="4.5" strokeLinecap="round" />
    <path d="M53.5 30.5 33.5 6.5M75.5 20.5 97.5 5.5" stroke="#F2C078" strokeWidth="3" strokeLinecap="round" />
    <circle cx="54" cy="30.5" r="5" fill="#2563EB" />
    <circle cx="75" cy="21" r="5" fill="#2563EB" />
    <circle cx="52.5" cy="29" r="1.5" fill="#fff" opacity=".85" />
    <circle cx="73.5" cy="19.5" r="1.5" fill="#fff" opacity=".85" />
  </>
);

const DRAWINGS: Record<string, () => ReactNode> = { echo: Xylophone, free: Piano, names: Names, read: Read, rhythm: Drum };
/** What the round window of an island shows of each. */
const LOOKS: Record<string, { x?: number; y?: number; width: number }> = { echo: { y: 44, width: 80 }, free: { y: 42, width: 86 }, names: { x: 63, width: 84 }, read: { width: 90 }, rhythm: { width: 80 } };

export const cover: EngineCover = {
  icon: 'music',
  Cover: ({ config }) => {
    const Drawing = DRAWINGS[config.mode] ?? Xylophone;
    return (
      <Look {...(LOOKS[config.mode] ?? LOOKS.echo)}>
        <Scene>
          <Drawing />
        </Scene>
      </Look>
    );
  },
};
