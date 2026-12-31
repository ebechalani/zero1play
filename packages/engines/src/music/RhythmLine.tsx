import type { Ref } from 'react';
import { landingsOf, type Judgement, type Rhythm } from './rhythm.ts';

/** Room for one short beat. */
const UNIT = 22;
const LONG = 15;
const SHORT = 9;
const REST = 4.5;
/** The ball, and how high it hops. */
const BALL = 6;
const HOP = 15;
/** Height of the line of the friend, and of the line of the child. */
const FRIEND = 20;
const MINE = 58;

interface RhythmLineProps {
  rhythm: Rhythm;
  /** The beat that sounds. */
  now: number | null;
  /** How many beats the child has played. */
  taps: number;
  /** How the child played, to be compared. */
  judgement: Judgement | null;
  /** The ball that hops along the line. See `hop`. */
  runner: Ref<SVGGElement>;
  label: string;
}

/** Where a beat stands. A long one takes twice the room of a short one. */
const middleOf = (at: number, isLong: boolean) => (at + (isLong ? 1 : 0.5)) * UNIT;

/** Lets the ball hop from dot to dot, so that a child sees when the next beat comes. */
export function hop(ball: SVGGElement, pattern: string, units: number, pace: number): void {
  const landings = landingsOf(pattern);
  const timing = { duration: units * pace };
  const heightOn = (sign: string) => FRIEND - BALL - (sign === 'L' ? LONG : sign === 's' ? SHORT : REST);
  ball.animate(
    [...landings, { ...landings.at(-1)!, at: units }].map(({ at, middle }) => ({ offset: at / units, opacity: 1, transform: `translateX(${middle * UNIT}px)` })),
    timing,
  );
  const ups = landings.flatMap(({ at, sign }, index) => {
    const next = landings[index + 1];
    const down = { offset: at / units, transform: `translateY(${heightOn(sign)}px)`, easing: 'ease-out' };
    if (!next) return [down, { ...down, offset: 1 }];
    return [down, { offset: (at + next.at) / 2 / units, transform: `translateY(${Math.min(heightOn(sign), heightOn(next.sign)) - HOP}px)`, easing: 'ease-in' }];
  });
  ball.firstElementChild!.animate(ups, timing);
}
export function stand(ball: SVGGElement): void {
  for (const animation of ball.getAnimations({ subtree: true })) animation.cancel();
}

/** Big and small dots on a line, and below them the beats of the child. */
export function RhythmLine({ rhythm: { beats, rests, units }, now, taps, judgement, runner, label }: RhythmLineProps) {
  const width = units * UNIT;
  return (
    <svg viewBox={`-8 -25 ${width + 16} 100`} className="mu-line" role="img" aria-label={label} direction="ltr">
      <path d={`M0 ${FRIEND}H${width}`} className="mu-track" />
      {rests.map((at) => (
        <circle key={at} cx={at * UNIT} cy={FRIEND} r={REST} className="mu-rest" />
      ))}
      {beats.map(({ at, isLong }, index) => (
        <g key={at} transform={`translate(${middleOf(at, isLong)} ${FRIEND})`} data-now={index === now || undefined} className="mu-dot">
          <circle cy="2.5" r={isLong ? LONG : SHORT} className="mu-dot-side" />
          <circle r={isLong ? LONG : SHORT} className="mu-dot-top" />
          <ellipse cx={isLong ? -5 : -3} cy={isLong ? -7 : -4} rx={isLong ? 4 : 2.4} ry={isLong ? 2.2 : 1.4} transform="rotate(-28)" className="mu-dot-shine" />
        </g>
      ))}
      <g ref={runner} className="mu-runner">
        <g>
          <circle r={BALL} className="mu-ball" />
          <circle cx="-2" cy="-2.3" r="1.6" className="mu-ball-shine" />
        </g>
      </g>
      <path d={`M0 ${MINE}H${width}`} className="mu-track" />
      {/* While the child plays nobody judges, so every beat falls on its place. */}
      {(judgement?.places ?? beats.slice(0, taps).map(({ at }) => at)).map((place, index) => {
        const isLong = beats[index]?.isLong ?? false;
        const fits = judgement?.fits[index];
        return (
          <g key={index} transform={`translate(${Math.min(width - 4, middleOf(place, isLong))} ${MINE})`} data-fits={fits}>
            <g className="mu-mine">
              <circle r={isLong ? LONG - 2 : SHORT} />
              {fits !== undefined && <path d={fits ? 'm-3.5.4 2.6 2.7 4.6-5.4' : 'M0-3.8v3.6M0 3.7h.01'} />}
            </g>
          </g>
        );
      })}
    </svg>
  );
}
