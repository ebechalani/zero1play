import { useLocale } from '@zero1/i18n';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

const LETTERS = { en: 'ABC', fr: 'ABC', ar: 'ابت' };

const Cloud = ({ x, y, size, tint, sign }: { x: number; y: number; size: number; tint: string; sign: string | number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <g fill={tint} transform="translate(0 1.6)">
      <rect x="-17" y="0" width="34" height="11" rx="5.5" />
      <circle cx="-8" cy="1" r="6.5" /><circle cx="3" cy="-3" r="9" /><circle cx="11" cy="2" r="6" />
    </g>
    <g fill="#fff">
      <rect x="-17" y="0" width="34" height="11" rx="5.5" />
      <circle cx="-8" cy="1" r="6.5" /><circle cx="3" cy="-3" r="9" /><circle cx="11" cy="2" r="6" />
    </g>
    <text x="0" y="8.5" textAnchor="middle" fontSize="13" fontWeight="700" fontFamily="var(--font-display)" fill="#1e2a5a">{sign}</text>
  </g>
);

const Plane = () => (
  <g>
    <path d="M22 51C19 41 19 32 23 30c4-2 9 1 11 6l6 14Z" fill="#e0455a" />
    <circle cx="26" cy="38" r="2.8" fill="#fff3dc" />
    <path d="M21 52c0-5 5-6 12-5l7 1h27c10 0 16 3 16 8 0 6-7 11-20 11H46C32 67 21 60 21 52Z" fill="url(#z1c-flight-red)" />
    <path d="M24 59c13 6 40 7 57 1-3 4-9 7-18 7H46c-10 0-18-3-22-8Z" fill="#fff3dc" />
    {/* A Zero looks out of the cockpit. */}
    <circle cx="55" cy="42" r="8.5" fill="url(#z1c-flight-blue)" />
    <ellipse cx="55.8" cy="42.5" rx="5.2" ry="5.8" fill="#1e2a5a" />
    <ellipse cx="54" cy="42" rx="1" ry="1.5" fill="#a5f3ec" /><ellipse cx="58.5" cy="42" rx="1" ry="1.5" fill="#a5f3ec" />
    <path d="M42 49c0-1.5 1-2.5 2.5-2.5h23c1.5 0 2.5 1 2.5 2.5s-1 2.5-2.5 2.5h-23c-1.5 0-2.5-1-2.5-2.5Z" fill="#fff3dc" />
    <path d="M66 46c1-4 2.5-7 5-9 1.5-1 2.5 0 2.2 1.5-.4 3-1.2 5.5-2.7 7.5Z" fill="#dff4ff" opacity="0.8" />
    <path d="M44 56h18c4 0 5 3 3 6l-4 8c-1.5 2.5-3.5 3.5-6 3.5h-5c-3 0-5-1.5-6-4l-3-8c-1-3 0-5.5 3-5.5Z" fill="url(#z1c-flight-yellow)" />
    <path d="M46 59h9" stroke="#fff" strokeOpacity="0.75" strokeWidth="2" strokeLinecap="round" />
    <path d="M26 50c4-1.5 8-1.5 12-.8" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    <ellipse cx="84" cy="56" rx="2.5" ry="13" fill="#fff" opacity="0.5" />
    <rect x="82.5" y="44" width="3" height="24" rx="1.5" fill="#e2a55c" />
    <circle cx="83.5" cy="56" r="3.8" fill="url(#z1c-flight-yellow)" />
  </g>
);

const Balloon = () => (
  <g>
    <path d="M44 48l2 11M56 48l-2 11" stroke="#8e5a34" strokeWidth="1.3" strokeLinecap="round" />
    <clipPath id="z1c-flight-skin"><path d="M50 6c13 0 22 9 22 21 0 11-9 16-14 23H42c-5-7-14-12-14-23C28 15 37 6 50 6Z" /></clipPath>
    <g clipPath="url(#z1c-flight-skin)">
      <rect x="26" y="4" width="50" height="48" fill="url(#z1c-flight-red)" />
      <ellipse cx="50" cy="28" rx="16" ry="27" fill="#fff3dc" />
      <ellipse cx="50" cy="28" rx="10" ry="27" fill="#fbbf24" />
      <ellipse cx="50" cy="28" rx="3.6" ry="27" fill="#fff3dc" />
    </g>
    <ellipse cx="38" cy="17" rx="3" ry="5.5" transform="rotate(38 38 17)" fill="#fff" opacity="0.75" />
    <circle cx="50" cy="59" r="6" fill="url(#z1c-flight-blue)" />
    <ellipse cx="50.5" cy="59.3" rx="3.7" ry="4.2" fill="#1e2a5a" />
    <ellipse cx="49.3" cy="58.8" rx="0.8" ry="1.1" fill="#a5f3ec" /><ellipse cx="52.2" cy="58.8" rx="0.8" ry="1.1" fill="#a5f3ec" />
    <path d="M40 63h20l-2 9c-.3 1.5-1.3 2-2.5 2h-11c-1.2 0-2.200-.5-2.5-2Z" fill="#dca05a" />
    <rect x="38.5" y="61.5" width="23" height="3.4" rx="1.7" fill="#f7cf93" />
  </g>
);

/** The sea below the letters, mountains in the evening below the leaps, and a meadow below the numbers. */
function Ground({ mode }: { mode: string }) {
  if (mode === 'letters') {
    return (
      <>
        <path d="M0 68q5-2.4 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0h20V120H0Z" fill="#5cc4ee" />
        <path d="M0 74q5-2.4 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0h20V120H0Z" fill="#2f9fdd" />
      </>
    );
  }
  if (mode === 'steps') {
    return (
      <>
        <path d="M-6 80 16 50c2-2.5 5-2.5 7 0l22 30ZM52 80l20-24c2-2 4-2 6 0l22 24Z" fill="#9a8bdc" />
        <path d="M10.5 57.5 16 50c2-2.5 5-2.5 7 0l5.5 7.5c-2.5.5-3.5-1-5.5-1-2.5 0-2.5 2.5-5 2.5s-3-2-7.5-1.5ZM67.5 61.5 72 56c2-2 4-2 6 0l4.5 5c-2.5.8-3.5-.5-5-.5-2 0-2.5 2-4.5 2s-3-1.5-5.5-1Z" fill="#fff" />
        <path d="M0 74c20-6 40-5 62-1s40 1 58-2h20V120H0Z" fill="#5fa87e" />
      </>
    );
  }
  return <path d="M0 72c20-8 40-7 62-2s40 2 58-3h20V120H0Z" fill="#7fd08a" />;
}

function Cover({ config }: CoverProps) {
  const { lang, n } = useLocale();
  const signs = config.mode === 'letters' ? [...LETTERS[lang]] : config.mode === 'steps' ? [5, 10, 15].map((step) => n(step * (config.table ? config.table / 5 : 1))) : [1, 2, 3].map(n);
  const flies = config.levels?.[2]?.craft === 'balloon' ? 'balloon' : 'plane';
  return (
    <Look x={66} width={86}>
      <Scene>
        <defs>
          <linearGradient id="z1c-flight-sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="80"><stop stopColor="#4fb2f7" /><stop offset="1" stopColor="#dff5ff" /></linearGradient>
          <linearGradient id="z1c-flight-evening" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="80"><stop stopColor="#6f8ff0" /><stop offset="0.45" stopColor="#c3a6f0" /><stop offset="1" stopColor="#ffc9a8" /></linearGradient>
          <linearGradient id="z1c-flight-red" x1="0" y1="0" x2="0.3" y2="1"><stop stopColor="#ffb3a9" /><stop offset="0.45" stopColor="#ff6b6b" /><stop offset="1" stopColor="#d93d58" /></linearGradient>
          <linearGradient id="z1c-flight-yellow" x1="0" y1="0" x2="0.3" y2="1"><stop stopColor="#ffe89d" /><stop offset="0.5" stopColor="#fbbf24" /><stop offset="1" stopColor="#ee8f1c" /></linearGradient>
          <radialGradient id="z1c-flight-blue" cx="0.34" cy="0.3"><stop stopColor="#93b8ff" /><stop offset="0.6" stopColor="#2563eb" /><stop offset="1" stopColor="#1b46b8" /></radialGradient>
        </defs>
        <rect x="-20" y="-30" width="160" height="140" fill={`url(#z1c-flight-${config.mode === 'steps' ? 'evening' : 'sky'})`} />
        <g fill="#fff" opacity="0.4">
          <rect x="4" y="16" width="22" height="7" rx="3.5" /><circle cx="13" cy="16" r="5" /><circle cx="19" cy="17" r="3.5" />
        </g>
        <Ground mode={config.mode} />
        <Cloud x={88} y={18} size={0.95} tint="#a5b5ee" sign={signs[0]} />
        <Cloud x={101} y={41} size={0.8} tint="#f0a3c8" sign={signs[1]} />
        <Cloud x={90} y={62} size={0.76} tint="#f0bd62" sign={signs[2]} />
        {flies === 'balloon' ? <g transform="translate(-6 0)"><Balloon /></g> : <g transform="translate(-10 -6)"><Plane /></g>}
      </Scene>
    </Look>
  );
}

export const cover: EngineCover = { icon: 'flight', Cover };
