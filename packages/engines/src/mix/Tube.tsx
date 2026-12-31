import { useRef, type Ref } from 'react';
import { FitText, usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Advice } from './advice.ts';
import { toCss } from './color.ts';
import { mixPaint, only, type Paint } from './pigments.ts';
import { Sign } from './Signs.tsx';
import { COLORS, S } from './strings.ts';

interface TubeProps {
  paint: Paint;
  /** Drops of it on the palette, and how many the recipe wants when a hint shows it. */
  count: number;
  wanted: number | null;
  /** Places for drops above the tube. */
  room: number;
  way?: Advice['way'];
  /** Asks to be touched. */
  invites: boolean;
  isActive: boolean;
  onSqueeze(): boolean;
  onTakeBack(): void;
  ref: Ref<HTMLButtonElement>;
}

const SHAKE = [{ transform: 'none' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'none' }];
const SQUEEZE = [{ transform: 'none' }, { transform: 'scale(0.84, 1.05)', offset: 0.35 }, { transform: 'scale(1.05, 0.98)', offset: 0.7 }, { transform: 'none' }];

/** A tube of paint, and above it the drops that came out of it. Touching these takes one of them back. */
export function Tube({ paint, count, wanted, room, way, invites, isActive, onSqueeze, onTakeBack, ref }: TubeProps) {
  const { t, n } = useLocale();
  const color = toCss(mixPaint(only(paint)));
  const name = t(COLORS[paint]);
  const toy = useRef<HTMLSpanElement>(null);
  const squeeze = usePress<HTMLButtonElement>(() => {
    const isOut = onSqueeze();
    if (document.documentElement.dataset.motion !== 'reduced') toy.current?.animate(isOut ? SQUEEZE : SHAKE, { duration: isOut ? 260 : 380, easing: 'ease-out' });
  });
  const back = usePress<HTMLButtonElement>(onTakeBack);
  const places = Math.max(room, count);
  return (
    <span className="mix-tube-place" data-paint={paint} style={{ color }}>
      <button type="button" className="mix-tally" aria-label={t(S.takeBack, { color: name, count: n(count) })} aria-disabled={count === 0 || !isActive} data-some={count > 0 || undefined} data-less={way === 'less' || undefined} data-cols={Math.min(4, Math.ceil(places / 2)) || 1} {...back}>
        <span className="mix-wells">
          {Array.from({ length: places }, (_, i) => <i key={i} data-full={i < count || undefined} data-wanted={(wanted !== null && i < wanted) || undefined} data-extra={(wanted !== null && i >= wanted && i < count) || undefined} />)}
        </span>
        {count > 0 && <b aria-hidden>−</b>}
      </button>
      <button ref={ref} type="button" className="mix-tube" aria-label={t(S.tube, { color: name })} aria-disabled={!isActive} data-tube={paint} data-more={way === 'more' || undefined} data-invites={invites || undefined} {...squeeze}>
        <span ref={toy} className="mix-tube-toy">
          <svg viewBox="0 0 80 132" aria-hidden>
            <path d="M28 104H52L49 121H31Z" fill="#E7D3AC" />
            <path d="M28 104H46L44 121H31Z" fill="#FFF8E6" />
            <rect x="33" y="119" width="14" height="9" rx="4.500" fill="currentColor" />
            <path d="M10 9H70L74 78C74 96 60 107 40 107C20 107 6 96 6 78Z" fill="currentColor" />
            <path d="M10 9H70L74 78C74 96 60 107 40 107C20 107 6 96 6 78Z" fill="url(#mix-tube-round)" />
            <path d="M17 24L14 74Q14 84 20 90" fill="none" stroke="#fff" strokeWidth="6.500" strokeLinecap="round" opacity="0.72" />
            <rect x="5" y="2" width="70" height="15" rx="6" fill="#AFBCE0" />
            <rect x="5" y="1" width="70" height="12" rx="6" fill="#E9EFFD" />
            <path d="M13 7H67" stroke="#B9C6E8" strokeWidth="2.500" strokeLinecap="round" strokeDasharray="0.100 6" />
          </svg>
          <span className="mix-label"><Sign of={paint} /><FitText>{name}</FitText></span>
        </span>
      </button>
    </span>
  );
}

/** Light and shade of all tubes. */
export const TubeShades = () => (
  <svg width="0" height="0" className="absolute" aria-hidden>
    <linearGradient id="mix-tube-round" x1="0" x2="1" y2="0.15">
      <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
      <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.6" stopColor="#241a5e" stopOpacity="0" />
      <stop offset="1" stopColor="#241a5e" stopOpacity="0.4" />
    </linearGradient>
  </svg>
);
