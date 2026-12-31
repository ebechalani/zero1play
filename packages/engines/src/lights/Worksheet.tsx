import type { CSSProperties } from 'react';
import { ExercisePages, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { reachOf, shortest } from './house.ts';
import { goalOf, type LightsConfig, type LightsRound } from './logic.ts';
import './paper.css';
import { CRESCENT } from './rooms.ts';
import { PRESSES, S } from './strings.ts';

/** Two houses on a page, what a press does, and small houses to try it out. */
export function Worksheet({ rounds, answers }: WorksheetProps<LightsConfig, LightsRound>) {
  const { t } = useLocale();
  const goals = new Set(rounds.map(({ goal }) => goal));
  const todo = goals.size > 1 ? S.paperBoth : goals.has('sleep') ? S.paperSleep : S.paperParty;
  return (
    <ExercisePages items={rounds} perPage={2} instruction={t(todo)}>
      {(round) => <Exercise round={round} answers={answers} />}
    </ExercisePages>
  );
}

/** Whoever needs many presses wants to see what happens in between. */
const tries = (best: number) => (best < 3 ? 2 : best < 5 ? 4 : 6);

function Exercise({ round, answers }: { round: LightsRound; answers: boolean }) {
  const { t, tn } = useLocale();
  const { size, goal, lit, best } = round;
  const middle = Math.floor(size / 2) * (size + 1);
  return (
    <div className="lo-paper">
      <PaperHouse size={size} lit={lit} goal={goal} crosses={answers ? shortest(round, lit, goalOf(round))! : 0} />
      <div className="lo-paper-side">
        <b>{tn(PRESSES, best)}</b>
        <p>{t(S.paperRule)}</p>
        <Grid size={size} dots={reachOf(round, middle)} crosses={1 << middle} width={27} />
        <p>{t(S.paperTry)}</p>
        <div className="lo-paper-tries" dir="ltr">
          {Array.from({ length: tries(best) }, (_, i) => <Grid key={i} size={size} width={20} />)}
        </div>
      </div>
    </div>
  );
}

/** Marks for one window, in a square of 100. */
const Cross = () => <path d="M24 24L76 76M76 24L24 76" data-cross />;
const Bulb = () => (
  <g data-bulb>
    <path d="M50 18A26 26 0 0 0 36 66Q39 69 40 75H60Q61 69 64 66A26 26 0 0 0 50 18Z" />
    <path d="M41 83H59" />
  </g>
);
const eachOf = (size: number) => Array.from({ length: size * size }, (_, cell) => ({ cell, x: (cell % size) * 100, y: Math.floor(cell / size) * 100, bit: 1 << cell }));

function PaperHouse({ size, lit, goal, crosses }: { size: number; lit: number; goal: LightsRound['goal']; crosses: number }) {
  const side = size * 100;
  const roof = size * 24 + 20;
  return (
    <svg className="lo-paper-house" viewBox={`-34 ${-roof - 10} ${side + 68} ${side + roof + 38}`} style={{ '--line': size * 1.5 } as CSSProperties} aria-hidden="true">
      <path d={`M-26 -8L${side * 0.14} ${-roof}H${side * 0.86}L${side + 26} -8Z`} />
      <g transform={`translate(${side / 2} ${-roof / 2 - 4}) scale(${roof / 130})`}>
        <circle r="50" />
        {goal === 'sleep' ? <path d={CRESCENT} transform="translate(-34 -34) scale(0.68)" data-moon /> : <path d="M0 -34C24 -34 26 -4 4 14L9 24H-9L-4 14C-26 -4 -24 -34 0 -34ZM0 24Q8 34 0 42" data-balloon />}
      </g>
      <rect x="-16" y="-8" width={side + 32} height={side + 28} rx="14" />
      {eachOf(size).map(({ cell, x, y, bit }) => (
        <g key={cell} transform={`translate(${x} ${y})`} data-lit={(lit & bit) !== 0 || undefined}>
          <rect x="7" y="7" width="86" height="86" rx="14" />
          {(lit & bit) !== 0 && <Bulb />}
          {(crosses & bit) !== 0 && <Cross />}
        </g>
      ))}
    </svg>
  );
}

function Grid({ size, width, dots = 0, crosses = 0 }: { size: number; width: number; dots?: number; crosses?: number }) {
  return (
    <svg className="lo-paper-grid" viewBox={`-4 -4 ${size * 100 + 8} ${size * 100 + 8}`} style={{ width: `${width}mm` }} aria-hidden="true">
      {eachOf(size).map(({ cell, x, y, bit }) => (
        <g key={cell} transform={`translate(${x} ${y})`} data-changes={(dots & bit) !== 0 || undefined}>
          <rect x="4" y="4" width="92" height="92" rx="12" />
          {(crosses & bit) !== 0 && <Cross />}
        </g>
      ))}
    </svg>
  );
}
