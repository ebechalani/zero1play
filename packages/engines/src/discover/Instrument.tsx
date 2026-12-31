// Sixteen instruments as toys: a soft light from the upper left, a deeper edge at the lower right.
import { memo, useId, type ReactNode } from 'react';
import type { InstrumentId } from './pools.ts';

/** Light, body and edge. */
const TONES = {
  amber: ['#FFC27A', '#E07F33', '#A44A20'],
  honey: ['#FFE7B0', '#F2B95C', '#C07A35'],
  brown: ['#C98A5A', '#93532F', '#5E2F25'],
  dark: ['#7A5A6A', '#4A3145', '#2C1C33'],
  cream: ['#FFFFFF', '#FFF1D6', '#E2BE8B'],
  steel: ['#F6F9FF', '#B9C6E8', '#6C7BB0'],
  red: ['#FF9C8F', '#EB4B4B', '#A3264A'],
  blue: ['#93B8FF', '#3B74F0', '#1E3FA8'],
  teal: ['#8FF0E2', '#1FBBAA', '#0B6F78'],
  yellow: ['#FFEBA6', '#FBBF24', '#D07413'],
  bamboo: ['#F6EFAE', '#D8C25C', '#96802F'],
} satisfies Record<string, [string, string, string]>;
type Tone = keyof typeof TONES;

/** Paints with the light of one tone. */
type Paint = (tone: Tone) => string;

const edge = (tone: Tone) => TONES[tone][2];
/** A body with its edge. */
const Solid = ({ d, tone, paint, x = 1.4, y = 2.6 }: { d: string; tone: Tone; paint: Paint; x?: number; y?: number }) => (
  <>
    <path d={d} fill={edge(tone)} transform={`translate(${x} ${y})`} />
    <path d={d} fill={paint(tone)} />
  </>
);
/** A stick with its edge. */
const Stick = ({ d, tone, width }: { d: string; tone: Tone; width: number }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={edge(tone)} strokeWidth={width} transform="translate(0.9 1.6)" />
    <path d={d} stroke={TONES[tone][1]} strokeWidth={width} />
    <path d={d} stroke={TONES[tone][0]} strokeWidth={width * 0.3} transform={`translate(${-width * 0.16} ${-width * 0.16})`} opacity="0.8" />
  </g>
);
const Strings = ({ d, color = '#FFF8E6', width = 0.9 }: { d: string; color?: string; width?: number }) => <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />;
const Shine = ({ d, width = 3 }: { d: string; width?: number }) => <path d={d} fill="none" stroke="#fff" strokeOpacity="0.72" strokeWidth={width} strokeLinecap="round" />;
const Dots = ({ at, r, fill }: { at: number[][]; r: number; fill: string }) => (
  <g fill={fill}>
    {at.map(([x, y]) => (
      <circle key={`${x} ${y}`} cx={x} cy={y} r={r} />
    ))}
  </g>
);

const DRAWINGS: Record<InstrumentId, (paint: Paint) => ReactNode> = {
  violin: (paint) => (
    <>
      <g transform="rotate(24 48 48) translate(-6 1)">
        <Stick d="M48 10v32" tone="dark" width={6} />
        <Stick d="M48 7c5 0 5-5 1-5" tone="brown" width={4.5} />
        <Dots at={[[42.5, 12], [53.5, 14], [42.5, 18]]} r={2.2} fill="#2C1C33" />
        <Solid d="M48 34C36 34 30 41 31 49c.6 5 5 5 5 9.5S28 65 28 74c0 10 9 17 20 17s20-7 20-17c0-9-8-11-8-15.5s4.4-4.5 5-9.5c1-8-5-15-17-15Z" tone="amber" paint={paint} />
        <path d="M39 56c-3 3 1 7-2 11M57 56c3 3-1 7 2 11" fill="none" stroke="#6B2A1C" strokeWidth="2" strokeLinecap="round" />
        <path d="M44 74h8l1.5 12h-11Z" fill="#4A3145" />
        <path d="M42 67h12" stroke="#FFE7B0" strokeWidth="3" strokeLinecap="round" />
        <path d="M45.5 14h5V52h-5Z" fill="#4A3145" />
        <Strings d="M46.3 14V78M48 14V78M49.7 14V78" />
        <Shine d="M36 44c1-3 3-5 6-6M33 76c0-3 1-5 3-7" />
      </g>
      <g transform="rotate(52 48 48)">
        <path d="M86 12V84" stroke="#FFF8E6" strokeWidth="2" />
        <Stick d="M82 8c1.5 24 1.5 52 0 78" tone="brown" width={3.4} />
        <path d="M81 78h6v7h-6Z" fill="#4A3145" />
      </g>
    </>
  ),
  djembe: (paint) => (
    <>
      <Solid d="M18 24C18 44 36 50 37 62l-6 24c0 7 34 7 34 0L59 62C60 50 78 44 78 24Z" tone="brown" paint={paint} />
      <path d="M36.5 64c6 3 17 3 23 0" fill="none" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M33 82c7 3.5 23 3.5 30 0" fill="none" stroke="#EB4B4B" strokeWidth="3" strokeLinecap="round" />
      <path d="m20 32 7 14 8-10 8 17 5-15 6 15 8-17 7 10 7-14" fill="none" stroke="#FFF1D6" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      <ellipse cx="48" cy="26" rx="31" ry="12" fill="#5E2F25" />
      <ellipse cx="48" cy="23" rx="31" ry="12" fill="#EB4B4B" />
      <ellipse cx="48" cy="21.5" rx="27.5" ry="9.8" fill={paint('cream')} />
      <Shine d="M29 18c4-3 9-4 13-4.5" />
      <Shine d="M25 46c2 3 5 5 7 7" width={2.5} />
    </>
  ),
  oud: (paint) => (
    <g transform="rotate(28 48 48) translate(-3 3)">
      <Stick d="M48 12 66 3" tone="dark" width={7} />
      <Dots at={[[53, 5], [59, 2.5], [57, 12], [63, 9.5]]} r={2} fill="#FFF1D6" />
      <Stick d="M48 14V40" tone="brown" width={9} />
      <Solid d="M48 28C28 38 19 54 21 69c2 15 13 23 27 23s25-8 27-23C77 54 68 38 48 28Z" tone="honey" paint={paint} />
      <path d="M48 28C28 38 19 54 21 69c.9 7 3.9 12.5 8 16.5C22 68 30 44 48 32Z" fill="#fff" opacity="0.25" />
      <circle cx="48" cy="62" r="9" fill="#5E2F25" />
      <circle cx="48" cy="62" r="9" fill="none" stroke="#C07A35" strokeWidth="2.4" />
      <Dots at={[[48, 58], [44.2, 61], [51.8, 61], [45.7, 65.5], [50.3, 65.5]]} r={1.5} fill="#F2B95C" />
      <Dots at={[[36, 56], [60, 56]]} r={3.2} fill="#5E2F25" />
      <path d="M38 81h20" stroke="#5E2F25" strokeWidth="4" strokeLinecap="round" />
      <path d="M44.5 14h7V50h-7Z" fill="#4A3145" />
      <Strings d="M45.5 14 43 81M47.3 14 46.3 81M48.9 14 49.7 81M50.5 14 53 81" />
    </g>
  ),
  'pan-flute': (paint) => (
    <g transform="rotate(-8 48 48)">
      {[72, 66, 60, 54, 48, 42, 36, 30].map((length, i) => {
        const x = 9 + i * 10;
        return (
          <g key={x}>
            <Solid d={`M${x} 18h9v${length - 5}a4.5 4.5 0 0 1-9 0Z`} tone={i % 2 ? 'honey' : 'bamboo'} paint={paint} />
            <ellipse cx={x + 4.5} cy="18" rx="4.5" ry="2.4" fill="#5E2F25" />
          </g>
        );
      })}
      <Solid d="M6 32h84a3 3 0 0 1 0 8H6a3 3 0 0 1 0-8Z" tone="red" paint={paint} x={0.5} y={2} />
      <path d="m12 36 5 0m5 0h5m5 0h5m5 0h5m5 0h5m5 0h5m5 0h5m5 0h4" stroke="#FFE7B0" strokeWidth="2.6" strokeLinecap="round" />
      <Shine d="M11.5 46v22M21.5 46v16" width={2} />
    </g>
  ),
  bagpipes: (paint) => (
    <>
      <Stick d="M52 44 46 8" tone="dark" width={6} />
      <Stick d="M62 44 64 6" tone="dark" width={6} />
      <Stick d="M71 47 83 12" tone="dark" width={6} />
      <path d="m47 18 .1.5M64 17v.5M79.5 23l-.2.5M49.5 32l.1.5M63.2 31v.5M75 36l-.2.5" stroke="#FFF1D6" strokeWidth="8.5" strokeLinecap="butt" />
      <Stick d="M27 46C20 38 17 32 12 24" tone="dark" width={5} />
      <Stick d="M30 76 21 92" tone="dark" width={6} />
      <Solid d="M15 58c-2-15 14-22 32-18s40 2 40 20-18 26-39 26-31-13-33-28Z" tone="red" paint={paint} />
      <g fill="none" strokeWidth="3" opacity="0.8">
        <path d="M31 41c-5 13-3 29 4 42M49 40c-4 14-3 30 3 45M68 42c-2 13 0 27 4 38" stroke="#1C7C61" />
        <path d="M17 54c22-5 47-4 69 2M18 69c20-4 45-3 64 5" stroke="#FBBF24" strokeWidth="2.2" />
      </g>
      <Shine d="M22 52c2-5 6-7 11-8" width={3.6} />
    </>
  ),
  'steel-drum': (paint) => (
    <>
      <Stick d="M24 56 15 90M72 56 81 90M30 76h36" tone="dark" width={4.5} />
      <path d="M8 40c0 26 14 36 40 36s40-10 40-36Z" fill={edge('steel')} />
      <path d="M8 38c0 25 14 34 40 34s40-9 40-34Z" fill={paint('steel')} />
      <ellipse cx="48" cy="38" rx="41" ry="18" fill="#56639A" />
      <ellipse cx="48" cy="36" rx="41" ry="18" fill="#E3EAFB" />
      <ellipse cx="48" cy="37" rx="36" ry="14.5" fill="#8FA0D2" />
      {[[48, 27.5, 10, 4], [69, 32, 8.5, 4], [27, 32, 8.5, 4], [72, 41, 7, 3.6], [24, 41, 7, 3.6], [38, 45.5, 9, 4], [58, 45.5, 9, 4], [48, 36.5, 8, 3.5]].map(([x, y, rx, ry]) => (
        <g key={`${x} ${y}`}>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#6C7BB0" />
          <ellipse cx={x - 0.5} cy={y - 0.7} rx={rx - 1} ry={ry - 0.9} fill="#D3DDF6" />
        </g>
      ))}
      <Stick d="M60 34 82 10" tone="honey" width={4} />
      <Stick d="M38 33 18 8" tone="honey" width={4} />
      <Dots at={[[59, 35], [39, 34]]} r={5} fill="#EB4B4B" />
      <Shine d="M14 50c2 6 5 9 9 12" />
    </>
  ),
  didgeridoo: (paint) => (
    <g transform="rotate(-42 48 48)">
      <Solid d="M-4 43c22-5 60-3 102-7 5 0 6 25 1 25-42 1-80 3-103-3-3-1-3-14 0-15Z" tone="brown" paint={paint} x={0.5} y={3} />
      <path d="M12 41.5v17M20 41.2v17.6M72 38.5v21.5M81 37.8v22.5" stroke="#EB4B4B" strokeWidth="4.5" />
      <path d="M16 41.5v17.3M76.5 38v22.3" stroke="#FBBF24" strokeWidth="2.6" />
      <Dots at={[[27, 45], [33, 50], [27, 55], [39, 45], [45, 50], [39, 55], [51, 45], [57, 50], [51, 55], [63, 45], [63, 55]]} r={1.9} fill="#FFF1D6" />
      <Dots at={[[33, 45], [33, 55], [45, 45], [45, 55], [57, 45], [57, 55], [39, 50], [51, 50]]} r={1.5} fill="#FF9640" />
      <ellipse cx="99" cy="48.5" rx="4.5" ry="12.5" fill="#C98A5A" />
      <ellipse cx="99.5" cy="48.5" rx="2.8" ry="9" fill="#2C1C33" />
      <Shine d="M0 45c3-.7 5-1 8-1.2M25 42.3h12" width={2.2} />
    </g>
  ),
  sitar: (paint) => (
    <g transform="rotate(24 48 48) translate(0 2)">
      <circle cx="42" cy="14" r="9.5" fill={edge('honey')} />
      <circle cx="41" cy="12.5" r="9.5" fill={paint('honey')} />
      <path d="M41.5 0h13v58h-13Z" fill={edge('brown')} transform="translate(1.4 1.5)" />
      <path d="M41.5 0h13v58h-13Z" fill={paint('brown')} />
      <path d="M42 10h12M42 16h12M42 22h12M42 28h12M42 34h12M42 40h12M42 46h12M42 52h12" stroke="#FFE7B0" strokeWidth="1.9" />
      <Dots at={[[57.5, 5], [57.5, 12], [57.5, 20], [57.5, 28]]} r={2.7} fill="#FFF1D6" />
      <Solid d="M48 50c-8 0-9 5-15 10-7 6-8 13-5 20 3 8 11 12 20 12s17-4 20-12c3-7 2-14-5-20-6-5-7-10-15-10Z" tone="amber" paint={paint} />
      <path d="M36 66c5-7 19-7 24 0" fill="none" stroke="#FFE7B0" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M39 77h18" stroke="#FFF1D6" strokeWidth="4" strokeLinecap="round" />
      <Strings d="M45 1V78M47 1V78M49 1V78M51 1V78" />
      <Shine d="M32 71c1-4 3-6 5-8M36 8c1-2 3-3 5-3.5" />
    </g>
  ),
  taiko: (paint) => (
    <>
      <Stick d="M22 92 34 66M74 92 62 66M20 86h56" tone="brown" width={6} />
      <Solid d="M12 42C12 22 27 8 48 8s36 14 36 34-15 34-36 34S12 62 12 42Z" tone="red" paint={paint} y={4} />
      <circle cx="48" cy="42" r="30" fill="#5E2F25" />
      <Dots at={Array.from({ length: 16 }, (_, i) => [48 + 27.3 * Math.cos((i * Math.PI) / 8), 42 + 27.3 * Math.sin((i * Math.PI) / 8)].map((value) => Math.round(value * 10) / 10))} r={1.7} fill="#FBBF24" />
      <circle cx="48" cy="42" r="24.5" fill={paint('cream')} />
      <circle cx="48" cy="42" r="10" fill="#EB4B4B" />
      <path d="M42 38c1-2.5 3-4 5.5-4.5" stroke="#fff" strokeOpacity="0.7" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <Stick d="M54 50 88 72" tone="honey" width={5.5} />
      <Stick d="M42 50 8 72" tone="honey" width={5.5} />
      <Shine d="M30 32c2-4 5-6 9-7.5" />
    </>
  ),
  darbuka: (paint) => (
    <>
      <Solid d="M20 26c0 18 17 22 18 36 .6 9-5 13-9 22 0 7 38 7 38 0-4-9-9.6-13-9-22 1-14 18-18 18-36Z" tone="teal" paint={paint} />
      <g fill="#FBBF24">
        {[30, 42, 54, 66].map((x) => (
          <path key={x} d={`m${x} ${x === 30 || x === 66 ? 37 : 39} 4.5 5.5-4.5 5.5-4.5-5.5Z`} />
        ))}
        <path d="m48 54 4 5-4 5-4-5ZM38 79l3.5 4-3.5 4-3.5-4ZM48 80l3.5 4-3.5 4-3.5-4ZM58 79l3.5 4-3.5 4-3.5-4Z" />
      </g>
      <path d="M38 69c6 2.5 14 2.5 20 0" fill="none" stroke="#FFF1D6" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="48" cy="28" rx="31" ry="11.5" fill="#6C7BB0" />
      <ellipse cx="48" cy="24.5" rx="31" ry="11.5" fill={paint('steel')} />
      <ellipse cx="48" cy="23.5" rx="26" ry="8.6" fill="#fff" />
      <Dots at={[[19.5, 29], [30, 34], [42, 37], [54, 37], [66, 34], [76.5, 29]]} r={2} fill="#F6F9FF" />
      <Shine d="M25 42c2 4 5 6 8 9" width={2.6} />
    </>
  ),
  mbira: (paint) => (
    <g transform="rotate(-6 48 48)">
      <Solid d="M22 8h52c7 0 11 5 11 12l-4 58c0 8-5 12-12 12H27c-7 0-12-4-12-12l-4-58C11 13 15 8 22 8Z" tone="brown" paint={paint} y={4} />
      <circle cx="48" cy="77" r="6.5" fill="#2C1C33" />
      <path d="M18 27h60" stroke="#5E2F25" strokeWidth="6" strokeLinecap="round" />
      {[34, 42, 50, 58, 64, 58, 50, 42, 34].map((length, i) => (
        <g key={i} strokeLinecap="round">
          <path d={`M${20 + i * 7} 17V${length + 5}`} stroke="#56639A" strokeWidth="5" transform="translate(0.8 1.5)" />
          <path d={`M${20 + i * 7} 17V${length + 4}`} stroke="#D3DDF6" strokeWidth="4.6" />
          <path d={`M${20 + i * 7} ${length + 1}v3`} stroke="#fff" strokeWidth="4.6" />
        </g>
      ))}
      <path d="M17 24h62" stroke="#FBBF24" strokeWidth="4" strokeLinecap="round" />
      <Shine d="M18 60l1 13" />
    </g>
  ),
  banjo: (paint) => (
    <g transform="rotate(30 48 48) translate(0 3)">
      <Stick d="M48 4V48" tone="amber" width={8.5} />
      <Solid d="M43-3h10l2 13H41Z" tone="dark" paint={paint} x={1} y={1.5} />
      <Dots at={[[39, 0], [39, 7], [57, 0], [57, 7], [55, 24]]} r={2.3} fill="#FFF1D6" />
      <path d="M44 22h8M44 28h8M44 34h8M44 40h8" stroke="#FFE7B0" strokeWidth="1.5" />
      <circle cx="49.2" cy="70.5" r="25" fill={edge('steel')} />
      <circle cx="48" cy="68" r="25" fill={paint('steel')} />
      <Dots at={Array.from({ length: 12 }, (_, i) => [48 + 22.6 * Math.cos((i * Math.PI) / 6), 68 + 22.6 * Math.sin((i * Math.PI) / 6)].map((value) => Math.round(value * 10) / 10))} r={1.8} fill="#6C7BB0" />
      <circle cx="48" cy="68" r="19.5" fill={paint('cream')} />
      <path d="M41 78h14" stroke="#93532F" strokeWidth="4" strokeLinecap="round" />
      <Strings d="M45 2 44.5 78M47 2l-.2 76M49 2l.2 76M51 2l.5 76" color="#93532F" width={0.8} />
      <Shine d="M34 62c1.5-4 4-7 8-8.5" />
    </g>
  ),
  guzheng: (paint) => (
    <g transform="rotate(-24 48 48)">
      <Stick d="M10 66v14M84 66v14" tone="dark" width={5} />
      <Solid d="M0 34C30 27 66 27 96 34c3 11 3 21 0 32-30 5-66 5-96 0-3-11-3-21 0-32Z" tone="amber" paint={paint} y={4} />
      <path d="M0 34c3-.7 6-1.3 9-1.8-2 11-2 24 0 35.2-3-.4-6-.9-9-1.4-3-11-3-21 0-32ZM96 34c-3-.7-6-1.3-9-1.8 2 11 2 24 0 35.2 3-.4 6-.9 9-1.4 3-11 3-21 0-32Z" fill="#4A3145" />
      <Strings d="M8 37C32 33 64 33 88 37M7.5 42.5c24-3 57-3 81 0M7.5 48h81M7.5 53.5c24 2 57 2 81 0M8 59c24 3 56 3 80 0M8.5 64c24 3 55 3 79 0" width={1.1} />
      <g fill="#FFF1D6" stroke="#C07A35" strokeWidth="0.7" strokeLinejoin="round">
        {[[26, 35], [34, 40.5], [42, 48], [50, 55], [58, 61], [66, 66.2]].map(([x, y]) => (
          <path key={x} d={`m${x - 3.5} ${y + 3.5} 3.5-8 3.5 8Z`} />
        ))}
      </g>
      <Shine d="M16 31.5c6-.8 12-1.3 18-1.5" width={2.4} />
    </g>
  ),
  nay: (paint) => (
    <g transform="rotate(-48 48 48)">
      <Solid d="M-8 41h112a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H-8Z" tone="bamboo" paint={paint} x={0} y={3} />
      <path d="M-8 40.5h-6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h6Z" fill="#4A3145" />
      <path d="M8 40v15.5M30 40v15.5M52 40v15.5M74 40v15.5M95 40v15.5" stroke="#96802F" strokeWidth="3" strokeLinecap="round" />
      <path d="M7 41v12M29 41v12M51 41v12M73 41v12M94 41v12" stroke="#FFF8CE" strokeWidth="1.5" strokeLinecap="round" />
      <Dots at={[[38, 46.5], [45, 46.5], [59, 46.5], [66, 46.5], [80, 46.5], [87, 46.5]]} r={2.7} fill="#4A3145" />
      <Shine d="M-2 43.7h7M12 43.7h14" width={2} />
    </g>
  ),
  qanun: (paint) => (
    <g transform="rotate(-8 48 48)">
      <Solid d="M6 24h54c3 0 5 1 7 4l25 38c3 5 0 8-5 8H6c-3 0-5-2-5-5V29c0-3 2-5 5-5Z" tone="honey" paint={paint} y={4} />
      <path d="M1 29c0-3 2-5 5-5h5v50H6c-3 0-5-2-5-5Z" fill="#93532F" />
      <Dots at={[[6, 30], [6, 37], [6, 44], [6, 51], [6, 58], [6, 65]]} r={1.9} fill="#FFF1D6" />
      <circle cx="30" cy="60" r="7" fill="#5E2F25" />
      <circle cx="30" cy="60" r="4" fill="none" stroke="#F2B95C" strokeWidth="1.8" />
      <circle cx="50" cy="61" r="4.5" fill="#5E2F25" />
      <path d="M61 26 88 71" stroke="#5E2F25" strokeWidth="4" strokeLinecap="round" />
      <Strings d="M10 29h52M10 34h55M10 39h58M10 44h61M10 49h64M10 54h67M10 59h70M10 64h73M10 69h76" width={1.1} />
      <Shine d="M16 26.5h16" width={2.2} />
    </g>
  ),
  balalaika: (paint) => (
    <g transform="rotate(24 48 48) translate(0 2)">
      <Stick d="M48 4V44" tone="dark" width={7} />
      <Solid d="M43.5-4h9l1.5 11H42Z" tone="red" paint={paint} x={1} y={1.5} />
      <Dots at={[[40, -1], [40, 4], [56, 1.5]]} r={2.2} fill="#FFF1D6" />
      <Solid d="M48 34c3 0 5 2 7 5l27 44c4 6 1 10-6 10H20c-7 0-10-4-6-10l27-44c2-3 4-5 7-5Z" tone="yellow" paint={paint} />
      <path d="M23 80h50l5 8H18Z" fill="#EB4B4B" opacity="0.9" />
      <Dots at={[[30, 84], [39, 84], [48, 84], [57, 84], [66, 84]]} r={1.8} fill="#FFE7B0" />
      <circle cx="48" cy="60" r="6" fill="#5E2F25" />
      <path d="M41 75h14" stroke="#5E2F25" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M45.5 6h5v34h-5Z" fill="#4A3145" />
      <Strings d="M46.3 6 45 75M48 6v69M49.7 6 51 75" />
      <Shine d="M30 68c3-6 6-11 9-16" />
    </g>
  ),
};

/** The tones in which something is painted with light. The others are only plain lines. */
const LIT: Tone[] = ['amber', 'honey', 'brown', 'dark', 'cream', 'steel', 'red', 'teal', 'yellow', 'bamboo'];

export const Instrument = memo(function Instrument({ id, className }: { id: InstrumentId; className?: string }) {
  const own = useId();
  return (
    <svg viewBox="-4 -4 104 104" className={className} aria-hidden="true">
      <defs>
        {LIT.map((tone) => (
          <radialGradient key={tone} id={own + tone} cx="0.3" cy="0.22" r="0.95">
            <stop offset="0" stopColor={TONES[tone][0]} />
            <stop offset="0.5" stopColor={TONES[tone][1]} />
            <stop offset="1" stopColor={TONES[tone][1]} />
          </radialGradient>
        ))}
      </defs>
      {DRAWINGS[id]((tone) => `url(#${own}${tone})`)}
    </svg>
  );
});
