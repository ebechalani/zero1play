import { faceSvg, type Back, type Someone } from '@zero1/engines/family/faces.ts';
import type { Look as Appearance } from '@zero1/engines/family/looks.ts';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const someone = (sex: Someone['sex'], age: Someone['age'], style: Appearance['style'], more: Partial<Appearance>): Someone => ({ sex, age, look: { skin: 1, hair: 1, wear: 0, style, ...more } });
const MOTHER = someone('f', 'grown', 'waves', { hair: 2, wear: 1 });
const FATHER = someone('m', 'grown', 'part', { skin: 2, hair: 0, wear: 0, beard: 'full' });
const ME = someone('f', 'child', 'pigtails', { hair: 0, wear: 3 });
const BROTHER = someone('m', 'child', 'curly', { skin: 2, hair: 2, wear: 4, glasses: true });
const GRANNY = someone('f', 'old', 'scarf', { skin: 2, hair: 5, wear: 2 });
const GRANDPA = someone('m', 'old', 'cap', { hair: 5, wear: 4, beard: 'moustache' });
const AUNT = someone('f', 'grown', 'curls', { hair: 3, wear: 5, glasses: true });

const RIMS = { white: ['#FFFFFF', '#A9B7E2'], gold: ['#FFD04A', '#D9820F'], violet: ['#9B70F8', '#47249E'] } as const;

/** Somebody in a ring, whose middle is (x, y). */
function Face({ who, x, y, r, rim = 'white', back = 'h', isGlad = false }: { who: Someone; x: number; y: number; r: number; rim?: keyof typeof RIMS; back?: Back; isGlad?: boolean }) {
  const [light, deep] = RIMS[rim];
  return (
    <g>
      <circle cx={x} cy={y + r * 0.12} r={r * 1.13} fill={deep} />
      <circle cx={x} cy={y} r={r * 1.13} fill={light} />
      <g transform={`translate(${x - r * 1.05} ${y - r * 1.05}) scale(${(r * 2.1) / 120})`} dangerouslySetInnerHTML={{ __html: faceSvg(who, { back, scope: 'cover', mood: isGlad ? 'laugh' : 'smile' }) }} />
    </g>
  );
}

const TUFTS = [[24, 20, 15], [40, 12, 14], [60, 9, 15], [80, 12, 14], [97, 20, 15], [104, 36, 14], [100, 52, 14], [84, 60, 14], [60, 62, 14], [36, 60, 14], [20, 52, 14], [16, 36, 14], [60, 36, 32], [36, 36, 22], [84, 36, 22]] as const;
const Leaves = () => (
  <>
    <defs>
      <linearGradient id="cover-family-leaves" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="70" y2="76">
        <stop offset="0" stopColor="#B4E583" />
        <stop offset=".45" stopColor="#7DCE66" />
        <stop offset="1" stopColor="#4DB262" />
      </linearGradient>
    </defs>
    <ellipse cx="60" cy="78" rx="42" ry="4" fill="#1E2A5A" opacity=".2" />
    <path d="M52 60C52 68 50 74 44 79H76C70 74 68 68 68 60Z" fill="#A8693F" />
    <path d="M52 60C52 68 50 74 44 79H56C58 74 59 68 59 60Z" fill="#C98A5A" />
    <g fill="#2B8653" transform="translate(0 2.4)">{TUFTS.map(([x, y, r]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={r} />)}</g>
    <g fill="url(#cover-family-leaves)">{TUFTS.map(([x, y, r]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={r} />)}</g>
  </>
);

const Ribbons = ({ d }: { d: string }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke="#B06F35" strokeWidth="4.2" transform="translate(0 1.2)" />
    <path d={d} stroke="#FFE3B0" strokeWidth="4.2" />
  </g>
);

const Sign = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="6.6" fill="#fff" />
    <circle r="5.5" fill="#7C4BF0" />
    <path d="M-1.9 -1.3C-1.9 -3.9 2.2 -3.8 2 -1.4C1.9 0 0 -0.1 0 1.3" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
    <circle cy="3.1" r=".95" fill="#fff" />
  </g>
);
const Star = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="6" fill="#fff" />
    <circle r="5" fill="#FBBF24" />
    <path d="M0 -3.4L1 -1.1L3.4 -.9L1.6 .8L2.1 3.2L0 1.9L-2.1 3.2L-1.6 .8L-3.4 -.9L-1 -1.1Z" fill="#8E3A05" />
  </g>
);

/** Father, mother, and the child with its brother. */
const Small = () => (
  <>
    <Ribbons d="M42 23H78M60 23V38Q60 41 57 41H45Q42 41 42 44V52M60 38Q60 41 63 41H75Q78 41 78 44V52" />
    <Face who={FATHER} x={40} y={23} r={13.5} />
    <Face who={MOTHER} x={80} y={23} r={13.5} />
    <Face who={ME} x={42} y={54} r={14} rim="gold" />
    <Face who={BROTHER} x={78} y={54} r={14} rim="violet" />
    <Star x={52.5} y={43.5} />
    <Sign x={89} y={43.5} />
  </>
);
/** Three generations, with an aunt. */
const Big = () => (
  <>
    <Ribbons d="M46 14H74M60 14V24.500H34V38M60 24.500H86V38M34 38V47Q34 50 37 50H57Q60 50 60 53V60" />
    <Face who={GRANDPA} x={45} y={14} r={10.5} back="f" />
    <Face who={GRANNY} x={75} y={14} r={10.5} back="f" />
    <Face who={MOTHER} x={34} y={38} r={11} />
    <Face who={AUNT} x={86} y={38} r={12} rim="violet" back="f" />
    <Face who={ME} x={60} y={59} r={11.5} rim="gold" />
    <Star x={69.5} y={50} />
    <Sign x={96} y={28.5} />
  </>
);
/** One of them is seen through a magnifying glass. */
const Search = () => (
  <>
    <Ribbons d="M46 14H74M60 14V24.500H34V40M60 24.500H86V40" />
    <Face who={GRANNY} x={45} y={14} r={10.5} back="m" />
    <Face who={GRANDPA} x={75} y={14} r={10.5} back="m" />
    <Face who={FATHER} x={32} y={43} r={11.5} />
    <g strokeLinecap="round">
      <path d="M92 63L104 75" stroke="#47249E" strokeWidth="9" transform="translate(0 1.6)" />
      <path d="M92 63L104 75" stroke="#8B5CF6" strokeWidth="9" />
      <path d="M93 62L102 71" stroke="#CDB8FF" strokeWidth="2" />
    </g>
    <Face who={AUNT} x={78} y={46} r={20} rim="gold" back="m" isGlad />
    <path d="M62 40A17.5 17.5 0 0 1 72 29.5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".85" />
  </>
);

const Cover = ({ config: { mode, levels } }: CoverProps) => (
  <Look y={39} width={82}>
    <Scene>
      <Leaves />
      {mode === 'find' ? <Search /> : levels?.[1]?.circle === 'near' ? <Small /> : <Big />}
    </Scene>
  </Look>
);

export const cover: EngineCover = { icon: 'family', Cover };
