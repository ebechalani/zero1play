import { useLocale } from '@zero1/i18n';
import { Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** A picture that is half joined, and what stands on its dots. */
interface Figure {
  dots: [number, number][];
  joined: number;
  labels: (number | string)[];
}
const LATIN = ['A', 'B', 'C', 'D', 'E', 'F'];
const ARABIC = ['ا', 'ب', 'ت', 'ث', 'ج', 'ح'];

const FIGURES: Record<string, Figure> = {
  next: { dots: [[60, 12], [75, 62], [33, 31], [87, 31], [45, 62]], joined: 4, labels: [] },
  numbers: { dots: [[60, 13], [86, 35], [81, 65], [39, 65], [34, 35]], joined: 3, labels: [1, 2, 3, 4, 5] },
  letters: { dots: [[60, 11], [84, 31], [74, 49], [60, 68], [46, 49], [36, 31]], joined: 3, labels: LATIN },
  steps: { dots: [[38, 65], [32, 25], [48, 40], [60, 14], [72, 40], [88, 25], [82, 65]], joined: 4, labels: [5, 10, 15, 20, 25, 30, 35] },
};

function Cover({ config }: CoverProps) {
  const { n, lang } = useLocale();
  const { dots, joined, labels } = FIGURES[config.mode] ?? FIGURES.numbers;
  const texts = config.mode === 'letters' && lang === 'ar' ? ARABIC : labels;
  const line = dots.slice(0, joined).map(([x, y]) => `${x},${y}`).join(' ');
  return (
    <Scene>
      <defs>
        <radialGradient id="cv-dots-night" cx=".35" cy=".2" r="1">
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
      <path d="M0 0H120V80H0Z" fill="url(#cv-dots-night)" />
      {[[12, 14, 0.8], [24, 58, 0.6], [104, 20, 0.9], [98, 68, 0.7], [18, 36, 0.5], [110, 48, 0.5], [48, 7, 0.5]].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill="#FFFFFF" opacity=".6" />
      ))}
      <polygon points={dots.map(([x, y]) => `${x},${y}`).join(' ')} fill="#FBBF24" opacity=".14" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <polyline points={line} stroke="#F08C1A" strokeWidth="5" />
        <polyline points={line} stroke="#FBBF24" strokeWidth="3.8" transform="translate(-.3 -.5)" />
        <polyline points={line} stroke="#FFF3C4" strokeWidth="1" transform="translate(-.8 -1.1)" />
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
  );
}

export const cover: EngineCover = { icon: 'dots', Cover };
