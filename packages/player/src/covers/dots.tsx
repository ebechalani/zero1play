import type { ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** A picture that is half joined, what stands on its dots, and what it will be. */
interface Figure {
  dots: [number, number][];
  joined: number;
  labels: (number | string)[];
  /** Where the line is not straight: the curves from each dot to the next. */
  curves?: string[];
  art: ReactNode;
}
const LATIN = ['A', 'B', 'C', 'D', 'E', 'F'];
const ARABIC = ['ا', 'ب', 'ت', 'ث', 'ج', 'ح'];
const HEART = ['C62 15 69 11 77 11', 'C87 11 93 20 90 31', 'C87 47 71 58 60 68', 'C49 58 33 47 30 31', 'C27 20 33 11 43 11', 'C51 11 58 15 60 24'];

const face = (y: number) => (
  <>
    <path d={`M52 ${y}v3.4M68 ${y}v3.4`} stroke="#1E2A5A" strokeWidth="3.2" strokeLinecap="round" />
    <path d={`M55.5 ${y + 5}q4.5 4.6 9 0`} fill="none" stroke="#1E2A5A" strokeWidth="2" strokeLinecap="round" />
  </>
);

const FIGURES: Record<string, Figure> = {
  next: {
    dots: [[60, 12], [75, 62], [33, 31], [87, 31], [45, 62]], joined: 4, labels: [],
    art: (
      <>
        <path d="M60 12L68 30L87 31L73 44L75 62L60 53L45 62L47 44L33 31L52 30Z" fill="#2CC5B8" stroke="#2CC5B8" strokeWidth="6" strokeLinejoin="round" />
        {face(36)}
      </>
    ),
  },
  numbers: {
    dots: [[60, 13], [86, 35], [81, 65], [39, 65], [34, 35]], joined: 3, labels: [1, 2, 3, 4, 5],
    art: (
      <>
        <path d="M39 35H81V65H39Z" fill="#FFF1D6" />
        <path d="M60 13L86 35H34Z" fill="#FF6B6B" stroke="#FF6B6B" strokeWidth="5" strokeLinejoin="round" />
        <path d="M54 65V53a6 6 0 0 1 12 0V65Z" fill="#2563EB" />
        <circle cx="60" cy="28" r="4" fill="#FFF1D6" />
      </>
    ),
  },
  letters: {
    dots: [[60, 24], [77, 11], [90, 31], [60, 68], [30, 31], [43, 11]], joined: 3, labels: LATIN, curves: HEART,
    art: (
      <>
        <path d={`M60 24${HEART.join('')}Z`} fill="#FF7BAC" />
        {face(36)}
      </>
    ),
  },
  steps: {
    dots: [[37, 65], [30, 27], [46, 42], [60, 13], [74, 42], [90, 27], [83, 65]], joined: 4, labels: [5, 10, 15, 20, 25, 30, 35],
    art: (
      <>
        <path d="M37 65L30 27L46 42L60 13L74 42L90 27L83 65Z" fill="#A78BFA" stroke="#A78BFA" strokeWidth="4" strokeLinejoin="round" />
        <circle cx="60" cy="52" r="5" fill="#FF6B6B" />
        <path d="M47 53h.1M73 53h.1" stroke="#5EEAD4" strokeWidth="6" strokeLinecap="round" />
      </>
    ),
  },
};

function Cover({ config }: CoverProps) {
  const { n, lang } = useLocale();
  const { dots, joined, labels, curves, art } = FIGURES[config.mode] ?? FIGURES.numbers;
  const texts = config.mode === 'letters' && lang === 'ar' ? ARABIC : labels;
  const line = dots.slice(0, joined).map(([x, y], i) => (i > 0 && curves ? curves[i - 1] : `${i === 0 ? 'M' : 'L'}${x} ${y}`)).join('');
  return (
    <Look width={config.mode === 'steps' || config.mode === 'letters' ? 86 : 78}>
      <Scene>
        <defs>
          <radialGradient id="cv-dots-night" gradientUnits="userSpaceOnUse" cx=".35" cy=".2" r="1" gradientTransform="scale(120 80)">
            <stop stopColor="#4A5FC4" />
            <stop offset=".5" stopColor="#2F3E96" />
            <stop offset="1" stopColor="#1D2560" />
          </radialGradient>
          <radialGradient id="cv-dots-pearl" cx=".35" cy=".28" r=".8">
            <stop stopColor="#FFFFFF" />
            <stop offset=".5" stopColor="#F3F6FF" />
            <stop offset="1" stopColor="#B3C1EC" />
          </radialGradient>
          <radialGradient id="cv-dots-gold" cx=".35" cy=".28" r=".8">
            <stop stopColor="#FFF8DC" />
            <stop offset=".45" stopColor="#FFD766" />
            <stop offset="1" stopColor="#F08C1A" />
          </radialGradient>
          <radialGradient id="cv-dots-glow">
            <stop offset=".35" stopColor="#FFE08A" stopOpacity=".95" />
            <stop offset="1" stopColor="#FBBF24" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d="M-20-30H140V110H-20Z" fill="url(#cv-dots-night)" />
        {[[12, 14, 0.8], [24, 58, 0.6], [104, 20, 0.9], [98, 68, 0.7], [18, 36, 0.5], [110, 48, 0.5], [48, 7, 0.5]].map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} fill="#FFFFFF" opacity=".6" />
        ))}
        <g opacity=".78">{art}</g>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={line} stroke="#F08C1A" strokeWidth="5" />
          <path d={line} stroke="#FBBF24" strokeWidth="3.8" transform="translate(-.3 -.5)" />
          <path d={line} stroke="#FFF3C4" strokeWidth="1" transform="translate(-.8 -1.1)" />
        </g>
        <circle cx={dots[joined][0]} cy={dots[joined][1]} r="13" fill="url(#cv-dots-glow)" />
        {dots.map(([x, y], i) => {
          const label = texts[i];
          return (
            <g key={i}>
              <circle cx={x} cy={y + 0.8} r={label === undefined && i > joined ? 4 : 7} fill="#0C1132" opacity=".3" />
              <circle cx={x} cy={y} r={label === undefined && i > joined ? 4 : 7} fill={`url(#cv-dots-${i <= joined ? 'gold' : 'pearl'})`} />
              {label !== undefined && (
                <text x={x} y={y} fontSize={config.mode === 'steps' ? 7.4 : 9} fontWeight="700" fill="#1E2A5A" textAnchor="middle" dominantBaseline="central" style={{ fontFamily: 'var(--font-display)' }}>
                  {typeof label === 'number' ? n(label) : label}
                </text>
              )}
            </g>
          );
        })}
      </Scene>
    </Look>
  );
}

export const cover: EngineCover = { icon: 'dots', Cover };
