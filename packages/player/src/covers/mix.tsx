import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** A big drop of paint that melts into the others. */
const Shine = ({ x, y, size = 1 }: { x: number; y: number; size?: number }) => <ellipse cx={x} cy={y} rx={4.5 * size} ry={2.2 * size} fill="#fff" opacity="0.85" transform={`rotate(-32 ${x} ${y})`} />;

/** The chameleon in the colour that is mixed. */
const Chameleon = ({ x, y, paint, shade }: { x: number; y: number; paint: string; shade: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-12 4C-23 3 -25 13 -21 18C-17 22 -11 18 -14 14" fill="none" stroke={shade} strokeWidth="4.4" strokeLinecap="round" />
    <path d="M-12 3.500C-23 2.500 -25 12.500 -21 17.500C-17 21.500 -11 17.500 -14 13.500" fill="none" stroke={paint} strokeWidth="3.6" strokeLinecap="round" />
    <path d="M-15 8C-17 -4 -8 -10 1 -10C11 -10 15 -2 14 5C13 12 8 14 0 14H-7C-12 14 -14 12 -15 8Z" fill={shade} />
    <path d="M-15 7C-17 -5 -8 -10.500 1 -10.500C10 -10.500 13 -3 12 4C11 11 7 12.500 0 12.500H-7C-12 12.500 -14 11 -15 7Z" fill={paint} />
    <path d="M1 -13C-3 -24 3 -33 12 -31C18 -30 20 -26 20 -22Z" fill={shade} />
    <path d="M-1 -13C-1 -22 6 -28 15 -28C25 -28 33 -20 33 -13C33 -5 26 -2 17 -2C7 -2 -1 -6 -1 -13Z" fill={shade} />
    <path d="M-1 -14C-1 -23 6 -28.500 15 -28.500C24 -28.500 31.500 -21 31.500 -14C31.500 -6.500 25 -3.800 16.500 -3.800C7 -3.800 -1 -7 -1 -14Z" fill={paint} />
    <circle cx="14" cy="-17" r="7.200" fill="#FFF6DC" />
    <ellipse cx="14.500" cy="-16.500" rx="3.900" ry="4.500" fill="#1E2A5A" />
    <circle cx="13" cy="-18.600" r="1.500" fill="#fff" />
    <path d="M15 -6.800Q23 -4 29.500 -10" fill="none" stroke="#1E2A5A" strokeWidth="1.900" strokeLinecap="round" />
    <ellipse cx="7.500" cy="-9" rx="3.200" ry="2.200" fill="#FF6B6B" opacity="0.5" />
    <path d="M2 -21Q4 -25.500 9 -26" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
  </g>
);

const Lamp = ({ x, paint, light }: { x: number; paint: string; light: string }) => (
  <g transform={`translate(${x} 73)`}>
    <path d="M-7 0Q-7 -9 0 -9T7 0Z" fill={light} />
    <ellipse cy="-4" rx="4" ry="3" fill="#fff" opacity="0.9" />
    <rect x="-9" y="-1.500" width="18" height="5" rx="2.500" fill={paint} />
    <path d="M-7 3H7L5.500 9H-5.500Z" fill="#7484BE" />
  </g>
);

/** Shade and colour. */
const RED = ['#B3203C', '#F0474C'];
const YELLOW = ['#DB9A00', '#FFD21F'];
const BLUE = ['#1F49B8', '#3F6FF2'];
const GREEN = ['#2C8A48', '#5DBB52'];
const PURPLE = ['#5B2494', '#9A55CF'];

/** Two colours run together on a palette, or three lamps meet on the stage of a theatre. */
function Mixture({ config }: CoverProps) {
  if (config.medium === 'light') {
    return (
      <Scene>
        <rect x="-10" y="-10" width="140" height="100" fill="#1B2150" />
        <circle cx="45" cy="42" r="23" fill="#FF3B40" />
        <circle cx="75" cy="42" r="23" fill="#3350FF" />
        <circle cx="60" cy="22" r="23" fill="#35F04E" />
        <path d="M37.700 20.200A23 23 0 0 1 60 24.600A23 23 0 0 1 67.300 43.800A23 23 0 0 1 37.700 20.200Z" fill="#FFF04A" />
        <path d="M82.300 20.200A23 23 0 0 0 60 24.600A23 23 0 0 0 52.700 43.800A23 23 0 0 0 82.300 20.200Z" fill="#46F2FF" />
        <path d="M60 24.600A23 23 0 0 1 60 59.400A23 23 0 0 1 60 24.600Z" fill="#FF55FF" />
        <path d="M60 24.600A23 23 0 0 1 67.300 43.800A23 23 0 0 1 52.700 43.800A23 23 0 0 1 60 24.600Z" fill="#fff" />
        <rect x="-10" y="66" width="140" height="24" fill="#B8713F" />
        <rect x="-10" y="66" width="140" height="3" fill="#7A4230" />
        <Chameleon x={56} y={53} paint="#FFFFFF" shade="#B9C6EE" />
        <Lamp x={28} paint="#FF4A4A" light="#FF9C94" /><Lamp x={60} paint="#2ECC55" light="#9CFFA8" /><Lamp x={92} paint="#3D5BF5" light="#9DB2FF" />
        {[0, 1].map((side) => (
          <g key={side} transform={side === 1 ? 'translate(120 0) scale(-1 1)' : undefined}>
            <path d="M-10 -10H22C21 24 16 40 7 50C4 56 5 62 6 70H-10Z" fill="#A3204A" />
            <path d="M-10 -10H18C17 22 12 38 3 49C1 56 1 62 2 70H-10Z" fill="#E4475E" />
            <path d="M4 -6C4 14 2 26 -2 36" fill="none" stroke="#FF9C9C" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          </g>
        ))}
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${i * 18 - 12} -6H${i * 18 + 6}V4A9 7 0 0 1 ${i * 18 - 12} 4Z`} fill={i % 2 ? '#E4475E' : '#C12C50'} />)}
      </Scene>
    );
  }
  // Two colours make a third one, or a painter has many of them.
  const isRich = config.levels?.[1]?.drops > 2;
  const [left, right, made] = isRich ? [RED, BLUE, PURPLE] : [YELLOW, BLUE, GREEN];
  return (
    <Scene>
      <ellipse cx="62" cy="70" rx="53" ry="11" fill="#1E2A5A" opacity="0.18" />
      <ellipse cx="60" cy="58" rx="53" ry="20" fill="#A9B8E6" />
      <ellipse cx="60" cy="55" rx="53" ry="20" fill="#F6F8FF" />
      <ellipse cx="22" cy="58" rx="6" ry="3.600" fill="#B4C3EA" />
      <path d="M38 59A15 9 0 0 1 53 49C60 47 66 52 64 59C62 67 38 69 38 59Z" fill={left[0]} />
      <path d="M38 57.500A15 9 0 0 1 53 47.500C60 45.500 66 50.500 64 57.500C62 65 38 67 38 57.500Z" fill={left[1]} />
      <path d="M100 58C100 50 88 46 78 49C70 51 64 53 65 59C66 67 100 67 100 58Z" fill={right[0]} />
      <path d="M100 56.500C100 48.500 88 44.500 78 47.500C70 49.500 64 51.500 65 57.500C66 65 100 65 100 56.500Z" fill={right[1]} />
      <path d="M58 48C64 45 74 45 78 49C82 54 76 63 68 63.500C59 64 52 60 53 55C53.500 51 55 49.500 58 48Z" fill={made[0]} />
      <path d="M58 47C64 44 73 44 77 48C80 53 75 61 67 61.500C59 62 52.500 58 53.500 53.500C54 50 55.500 48.500 58 47Z" fill={made[1]} />
      <Shine x={46} y={52} /><Shine x={90} y={51.500} />
      {isRich && <><ellipse cx="31" cy="46.500" rx="7" ry="4.200" fill={YELLOW[0]} /><ellipse cx="31" cy="45.700" rx="7" ry="4.200" fill={YELLOW[1]} /><Shine x={29} y={44.500} size={0.500} /></>}
      <Chameleon x={56} y={40} paint={made[1]} shade={made[0]} />
      <g transform="translate(100 26) rotate(28)">
        <path d="M-7 -17H7L8 5C8 10 4 12 0 12S-8 10 -8 5Z" fill={right[0]} /><path d="M-7 -17H5L6 5C6 9 3 11 0 11S-8 10 -8 5Z" fill={right[1]} />
        <rect x="-8.500" y="-20" width="17" height="4.500" rx="2" fill="#E9EFFD" /><rect x="-2.500" y="11" width="5" height="5" rx="1.500" fill="#FFF0CC" /><path d="M-4.500 -12L-5 2" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
      </g>
      <g transform="translate(20 26) rotate(-28)">
        <path d="M-7 -17H7L8 5C8 10 4 12 0 12S-8 10 -8 5Z" fill={left[0]} /><path d="M-7 -17H5L6 5C6 9 3 11 0 11S-8 10 -8 5Z" fill={left[1]} />
        <rect x="-8.500" y="-20" width="17" height="4.500" rx="2" fill="#E9EFFD" /><rect x="-2.500" y="11" width="5" height="5" rx="1.500" fill="#FFF0CC" /><path d="M-4.500 -12L-5 2" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
      </g>
    </Scene>
  );
}

const Cover = (props: CoverProps) => <Look {...(props.config.medium === 'light' ? {} : { y: 42, width: 78 })}><Mixture {...props} /></Look>;

export const cover: EngineCover = { icon: 'mix', Cover };
