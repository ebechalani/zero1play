// What can be seen on the front of a card, on the screen and on paper.
import { memo, type CSSProperties } from 'react';
import { draw, Drawing, ellipse } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { FitText, Picture } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { InstrumentPicture } from '../kit/music/InstrumentPicture.tsx';
import { groupOf } from './groups.ts';
import type { MemoryCard } from './logic.ts';
import { SIGNS, type Sum } from './sums.ts';
import type { Tune } from './tunes.ts';

/** Things to count when nobody has chosen pictures. */
const BALL = draw('memory-ball', (a) => a.ball(60, 60, 56, 56, 'coral', { inside: (b) => b.flat(ellipse(60, 60, 58, 17), '#FFFFFF', 0.9) }), 120, 120);

export const Things = memo(function Things({ count, picture, aspect }: { count: number; picture: Resource | undefined; aspect: number }) {
  const { places, size } = groupOf(count, aspect);
  return (
    <span className="mem-things" style={{ '--thing': size } as CSSProperties}>
      {places.map(({ x, y }) => (
        <span key={`${x} ${y}`} style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>
          {picture ? <Picture resource={picture} still alt="" /> : <Drawing svg={BALL} />}
        </span>
      ))}
    </span>
  );
});

/** A sum looks the same in every language. */
export const SumText = memo(function SumText({ sum: { a, operation, b } }: { sum: Sum }) {
  const { n } = useLocale();
  return (
    <FitText className="mem-sum" dir="ltr">
      {n(a)}
      <i>{SIGNS[operation]}</i>
      {n(b)}
    </FitText>
  );
});

/** Balls on a ladder: how a tune goes up and down. */
const Steps = ({ steps }: { steps: readonly number[] }) => (
  <svg viewBox="0 0 96 96" className="mem-steps">
    {[0, 1, 2, 3, 4].map((line) => (
      <path key={line} d={`M8 ${80 - line * 16}h80`} />
    ))}
    {steps.map((step, i) => {
      const [x, y] = [48 + (i - (steps.length - 1) / 2) * (steps.length > 3 ? 21 : 26), 80 - step * 16];
      return (
        <g key={i} data-step={step}>
          <circle cx={x} cy={y + 1.5} r="10" />
          <circle cx={x} cy={y} r="10" />
          <ellipse cx={x - 3.6} cy={y - 4.4} rx="3" ry="1.7" transform={`rotate(-30 ${x - 3.6} ${y - 4.4})`} />
        </g>
      );
    })}
  </svg>
);

/** While a card sounds it shows a wave, and afterwards what it was: so everybody can play, also without sound. */
export function SoundSign({ resource, tune, isSounding }: { resource: Resource | undefined; tune: Tune | undefined; isSounding: boolean }) {
  return (
    <span className="mem-sound" data-sounding={isSounding || undefined}>
      <span className="mem-wave">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className="mem-what">{!tune ? <Picture resource={resource} still /> : tune.shows === 'instrument' ? <InstrumentPicture name={tune.instrument} /> : <Steps steps={tune.steps} />}</span>
    </span>
  );
}

/** Letters and numbers. */
export const BigText = ({ card: { face, text, value } }: { card: MemoryCard }) => {
  const { n } = useLocale();
  return <FitText className="mem-big">{face === 'number' ? n(value!) : text}</FitText>;
};
