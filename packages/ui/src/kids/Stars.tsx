import { useEffect, useEffectEvent, useState, type CSSProperties } from 'react';
import { draw, Drawing, star } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { cx } from '../lib/cx.ts';
import { STARS } from '../strings.ts';

const outline = star(256, 272, 232, 118, 5, -90, 0.42);
const FULL = draw('ui-star', (a) => {
  a.solid(outline, 'yellow', { shade: 0.06 });
  a.shine(176, 196, 40, 18, -52, 0.8);
  a.shine(140, 240, 9, 9, 0, 0.7);
});
/** The place where a star goes: a shallow hollow, lit from the same side. */
const EMPTY = draw('ui-star-empty', (a) => {
  a.solid(outline, { light: '#DCE4F8', base: '#E9EEFC', deep: '#C3CEEE', shade: '#A9B7E2' }, { shade: 0.05, light: [0.9, 1.1] });
});

/** Directions in which small Zeros and Ones fly when a star lands. */
const SPARKS = [0, 45, 90, 135, 180, 225, 270, 315];

/** Milliseconds: before the first star, between two stars, and from the start of a fall to the landing in kids.css. */
const WAIT = 250;
const PAUSE = 420;
const FALL = 280;

export interface StarsProps {
  /** Stars earned. */
  value: number;
  max?: number;
  /** `sm` for cards, `md` for lists, `lg` for the end of a game. */
  size?: 'sm' | 'md' | 'lg';
  /** Let the stars land one after the other. */
  reveal?: boolean;
  /** Called at the moment a star lands, counting from 1. Time for a sound. */
  onLand?(star: number): void;
  className?: string;
}

/** Up to three stars for a finished game. */
export function Stars({ value, max = 3, size = 'md', reveal = false, onLand, className }: StarsProps) {
  const { tn, n } = useLocale();
  const shown = useReveal(value, reveal, onLand);
  return (
    <div role="img" aria-label={tn(STARS, value, { max: n(max) })} className={cx('z1-stars', className)} data-size={size} data-reveal={reveal || undefined}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className="z1-star">
          <Drawing svg={EMPTY} />
          {i < shown && <Drawing svg={FULL} className="z1-star-full" />}
          {i < shown && reveal && SPARKS.map((angle) => <i key={angle} className="z1-spark" style={{ '--angle': `${angle}deg` } as CSSProperties} />)}
        </span>
      ))}
    </div>
  );
}

/** How many stars are in view. Timers and not CSS delays, so that they still come one by one when motion is reduced. */
function useReveal(stars: number, reveal: boolean, onLand: StarsProps['onLand']): number {
  const [shown, setShown] = useState(0);
  const land = useEffectEvent((star: number) => onLand?.(star));
  useEffect(() => {
    if (!reveal) return;
    const timers: number[] = [];
    for (let star = 1; star <= stars; star++) {
      const start = WAIT + (star - 1) * PAUSE;
      timers.push(window.setTimeout(() => setShown(star), start), window.setTimeout(() => land(star), start + FALL));
    }
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      setShown(0);
    };
  }, [stars, reveal]);
  return reveal ? shown : stars;
}
