import type { Ref } from 'react';
import type { Judgement, Rhythm } from './rhythm.ts';

/** Room for one short beat. */
const UNIT = 22;
const LONG = 15;
const SHORT = 9;
/** Height of the line of the child. */
const MINE = 58;

interface RhythmLineProps {
  rhythm: Rhythm;
  /** The beat that sounds. */
  now: number | null;
  /** How many beats the child has played. */
  taps: number;
  /** How the child played, to be compared. */
  judgement: Judgement | null;
  /** The ball that runs along the line. */
  runner: Ref<SVGGElement>;
  label: string;
}

/** Where a beat stands. A long one takes twice the room of a short one. */
const middleOf = (at: number, isLong: boolean) => (at + (isLong ? 1 : 0.5)) * UNIT;
export const lineWidth = (units: number) => units * UNIT;

/** Big and small dots on a line, and below them the beats of the child. */
export function RhythmLine({ rhythm: { beats, rests, units }, now, taps, judgement, runner, label }: RhythmLineProps) {
  const width = lineWidth(units);
  return (
    <svg viewBox={`-8 -13 ${width + 16} 88`} className="mu-line" role="img" aria-label={label} direction="ltr">
      <path d={`M0 20H${width}`} className="mu-track" />
      {rests.map((at) => (
        <circle key={at} cx={at * UNIT} cy="20" r="4.5" className="mu-rest" />
      ))}
      {beats.map(({ at, isLong }, index) => (
        <g key={at} transform={`translate(${middleOf(at, isLong)} 20)`} data-now={index === now || undefined} className="mu-dot">
          <circle cy="2.5" r={isLong ? LONG : SHORT} className="mu-dot-side" />
          <circle r={isLong ? LONG : SHORT} className="mu-dot-top" />
          <ellipse cx={isLong ? -5 : -3} cy={isLong ? -7 : -4} rx={isLong ? 4 : 2.4} ry={isLong ? 2.2 : 1.4} transform="rotate(-28)" className="mu-dot-shine" />
        </g>
      ))}
      <g ref={runner} className="mu-runner">
        <path d="M0-1c-6 0-8.5-3.5-8.5-7.5A8.5 8.5 0 0 1 0-17a8.5 8.5 0 0 1 8.5 8.5C8.5-4.5 6-1 0 6Z" transform="translate(0 2)" />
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
