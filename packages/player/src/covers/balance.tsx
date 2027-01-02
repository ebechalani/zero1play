import { useLocale } from '@zero1/i18n';
import { Look, Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** Capsules on the board, with their shade and their light. */
const PAINTS = { leaf: ['#2E9E5B', '#6FCF5F', '#C6F08F'], turquoise: ['#0E8F86', '#2CC7B6', '#A5F3E8'] } as const;

const Wall = ({ d, paint = 'leaf' }: { d: string; paint?: keyof typeof PAINTS }) => (
  <g fill="none" strokeLinecap="round">
    <path d={d} stroke="#A8693A" strokeWidth="6" opacity="0.3" transform="translate(1.6 2.4)" />
    <path d={d} stroke={PAINTS[paint][0]} strokeWidth="5.4" transform="translate(0 1)" />
    <path d={d} stroke={PAINTS[paint][1]} strokeWidth="5.2" />
    <path d={d} stroke={PAINTS[paint][2]} strokeWidth="2" transform="translate(-0.4 -1)" />
  </g>
);

const Hole = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="7.4" fill="#FFFBEF" cx="0.5" cy="0.5" />
    <circle r="7" fill="#B9793E" />
    <circle r="6.2" fill="#2A1B5C" />
    <path d="M5 -2A5.4 5.4 0 0 1 -2 5A6.6 6.6 0 0 0 5 -2Z" fill="#A57BD0" opacity="0.8" />
  </g>
);

const Ball = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="2.4" cy="3.6" rx="10" ry="9.6" fill="#8E5A34" opacity="0.4" />
    <circle r="10.4" fill="#A92B55" />
    <circle r="10" cx="-0.3" cy="-0.4" fill="#E0455A" />
    <circle r="9" cx="-0.9" cy="-1.1" fill="#FF6B6B" />
    <circle cx="-6.4" cy="4.6" r="2" fill="#FFD978" />
    <circle cx="6.2" cy="-5" r="2.1" fill="#FFD978" />
    <circle cx="1" cy="7.4" r="1.9" fill="#FFD978" />
    <ellipse cx="-3" cy="-0.6" rx="1.5" ry="2" fill="#1E2A5A" />
    <ellipse cx="3.4" cy="-0.6" rx="1.5" ry="2" fill="#1E2A5A" />
    <circle cx="-3.5" cy="-1.4" r="0.6" fill="#fff" />
    <circle cx="2.9" cy="-1.4" r="0.6" fill="#fff" />
    <path d="M-1.6 2.4Q0.2 4.2 2 2.4" fill="none" stroke="#1E2A5A" strokeWidth="1.1" strokeLinecap="round" />
    <ellipse cx="-4.2" cy="-6.4" rx="2.6" ry="1.3" fill="#fff" opacity="0.85" transform="rotate(-32 -4.2 -6.4)" />
  </g>
);

function Disc({ x, y, children }: { x: number; y: number; children: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="1.2" cy="2.6" rx="8.2" ry="8" fill="#8E5A34" opacity="0.35" />
      <circle r="8" cy="1.3" fill="#1B46B8" />
      <circle r="8" fill="#4F86F5" />
      <circle r="6.4" cx="-0.7" cy="-0.9" fill="#7BA7FF" />
      <text y="3.9" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize="11" fill="#fff">
        {children}
      </text>
    </g>
  );
}

/** A board that leans, with the ball on its way. */
function Cover({ config }: CoverProps) {
  const { n } = useLocale();
  const hasNumbers = config.mode === 'numbers';
  const hasHoles = config.levels?.[1]?.boards !== 'wide';
  return (
    <Look x={61} width={84}>
      <Scene>
        <ellipse cx="62" cy="71" rx="44" ry="5" fill="#1E2A5A" opacity="0.18" />
        {/* Seen from the front, leaning to the lower right. */}
        <g transform="matrix(0.98 0.1 -0.1 0.93 6 -4)">
          <rect x="13" y="13.5" width="94" height="58" rx="11" fill="#8E5A34" />
          <rect x="13" y="11" width="94" height="57" rx="11" fill="#D89B58" />
          <rect x="13" y="10" width="94" height="56" rx="11" fill="#F2C078" />
          <path d="M21 13.2h16" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
          <rect x="18.6" y="15.6" width="82.8" height="44.8" rx="7" fill="#A8693A" />
          <rect x="20" y="17" width="82" height="44" rx="6.4" fill="#FFF0D2" />
          <path d="M20 31.5H102M20 46.5H102" stroke="#D9A25C" strokeWidth="0.7" opacity="0.6" />
          {hasNumbers ? (
            <>
              <Wall d="M56 17V33" />
              <Disc x={42} y={48}>{n(1)}</Disc>
              <Disc x={66} y={43}>{n(2)}</Disc>
              <Disc x={89} y={30}>{n(3)}</Disc>
              <Ball x={33} y={29} />
            </>
          ) : (
            <>
              <Wall d="M50 17V37" paint={hasHoles ? 'turquoise' : 'leaf'} />
              <Wall d="M75 61V42" paint={hasHoles ? 'turquoise' : 'leaf'} />
              {hasHoles && <Hole x={32} y={29} />}
              {hasHoles && <Hole x={36} y={52} />}
              <Hole x={62} y={27} />
              <Ball x={hasHoles ? 57 : 34} y={hasHoles ? 48 : 41} />
              <g transform="translate(90 49)">
                <circle r="8" fill="#E89A1C" />
                <circle r="6.6" fill="#FFD35C" />
                <path d="M0 -1V-22" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M1 -22Q5 -24 8.5 -22T16 -22V-13Q12 -11 8.5 -13T1 -12.5Z" fill="#FF6B6B" />
                <path d="M1 -15.5Q5 -17.5 8.5 -15.5T16 -16V-13Q12 -11 8.5 -13T1 -12.5Z" fill="#E0455A" />
                <circle cy="-22.4" r="2" fill="#FBBF24" />
              </g>
            </>
          )}
        </g>
      </Scene>
    </Look>
  );
}

export const cover: EngineCover = { icon: 'balance', Cover };
