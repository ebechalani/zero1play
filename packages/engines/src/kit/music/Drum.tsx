import { useEffect, useRef, type CSSProperties, type Ref } from 'react';
import { useReducedMotion } from '@zero1/engine-sdk';
import { cx } from '@zero1/ui';
import './instruments.css';
import { drumKeys } from './keys.ts';
import { useHands } from './useHands.ts';

export interface DrumProps {
  /** `time` is that of the event, in milliseconds. */
  onPlay(time: number): void;
  disabled?: boolean;
  /** Goes up with every beat of somebody else, and the drum shows it. */
  beats?: number;
  /** An invitation: it glows. */
  glows?: boolean;
  label: string;
  className?: string;
  style?: CSSProperties;
}

const ONE = [0];

/** A big drum. All of it is one button, and the space bar beats it as well. */
export function Drum({ onPlay, disabled, beats = 0, glows = false, label, className, style }: DrumProps) {
  const drawing = useRef<SVGSVGElement>(null);
  const calm = useReducedMotion();
  const bounce = () => {
    const [skin, wave] = drawing.current!.querySelectorAll('[data-moves]');
    wave!.animate([{ opacity: 0.95, transform: 'scale(0.3)' }, { opacity: 0, transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
    if (!calm) skin!.animate([{ transform: 'none' }, { transform: 'scale(1.03, 0.9)', offset: 0.25 }, { transform: 'scale(0.99, 1.04)', offset: 0.6 }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  };
  useEffect(() => {
    if (beats > 0) bounce();
  }, [beats]);
  const play = (_: number, time: number) => {
    bounce();
    onPlay(time);
  };
  const { isDown, hands } = useHands<HTMLDivElement>({ onPlay: play, disabled, pitches: ONE, keyMap: drumKeys });
  return (
    <div className={cx('mk-drum', className)} style={style} dir="ltr" data-glows={glows || undefined} data-down={isDown(0) || undefined} {...hands}>
      <button type="button" data-pitch={0} aria-label={label}>
        <DrumDrawing ref={drawing} />
      </button>
    </div>
  );
}

function DrumDrawing({ ref }: { ref: Ref<SVGSVGElement> }) {
  return (
    <svg ref={ref} viewBox="0 0 240 200" aria-hidden="true">
      <defs>
        <linearGradient id="mk-drum-side" x1="0" x2="1">
          <stop stopColor="#FFB3A9" />
          <stop offset=".3" stopColor="#FF6B6B" />
          <stop offset=".78" stopColor="#E0455A" />
          <stop offset="1" stopColor="#A92B55" />
        </linearGradient>
        <linearGradient id="mk-drum-rim" x1="0" x2="1">
          <stop stopColor="#FFF0BF" />
          <stop offset=".35" stopColor="#FBBF24" />
          <stop offset="1" stopColor="#E07A16" />
        </linearGradient>
        <radialGradient id="mk-drum-skin" cx=".38" cy=".3" r=".8">
          <stop stopColor="#FFFFFF" />
          <stop offset=".6" stopColor="#FFF4DC" />
          <stop offset="1" stopColor="#F2C98C" />
        </radialGradient>
      </defs>
      <g data-moves style={{ transformOrigin: '120px 186px' }}>
        <path d="M20 62V148c0 25 45 44 100 44s100-19 100-44V62Z" fill="url(#mk-drum-side)" />
        <path d="M24 92 53 172 84 103 120 184 156 103 187 172 216 92" fill="none" stroke="#FFF4DC" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
        {[53, 120, 187].map((x) => (
          <circle key={x} cx={x} cy={x === 120 ? 180 : 169} r="8" fill="url(#mk-drum-rim)" />
        ))}
        <path d="M14 140v10c0 27 47 47 106 47s106-20 106-47v-10c0 27-47 47-106 47S14 167 14 140Z" fill="url(#mk-drum-rim)" />
        <path d="M14 58v14c0 27 47 47 106 47s106-20 106-47V58Z" fill="url(#mk-drum-rim)" />
        <path d="M30 88c7 9 18 16 32 21" fill="none" stroke="#FFFFFF" strokeOpacity=".75" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="120" cy="58" rx="106" ry="47" fill="#FFE08A" />
        <ellipse cx="120" cy="59" rx="95" ry="40" fill="url(#mk-drum-skin)" />
        <ellipse data-moves cx="120" cy="59" rx="88" ry="36" fill="none" stroke="#FF9640" strokeWidth="9" opacity="0" style={{ transformOrigin: '120px 59px' }} />
        <ellipse cx="78" cy="42" rx="24" ry="6.5" fill="#FFFFFF" opacity=".85" transform="rotate(-14 78 42)" />
      </g>
    </svg>
  );
}
