import { createRng } from '@zero1/core';
import { AnswerBox, ExercisePages, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { CSSProperties, ReactNode } from 'react';
import { ArrowPicture, BoardPicture } from './Board.tsx';
import { spotIn } from './board.ts';
import type { ReachConfig, ReachRound } from './logic.ts';
import './paper.css';
import type { StonesRound } from './plan.ts';
import { totalOf, waysTo, type TargetRound } from './rings.ts';
import { SIGN, solve } from './stones.ts';
import { SignMark } from './StoneToy.tsx';
import { PAPER } from './strings.ts';

/** Stones with room to write the sums, and targets to add up. */
export function Worksheet({ rounds }: WorksheetProps<ReachConfig, ReachRound>) {
  const { t } = useLocale();
  if (rounds.length === 0) return null;
  const [first] = rounds;
  const todo = first.mode === 'goal' ? PAPER.goal : first.mode === 'twenty-four' ? PAPER.all : PAPER[first.way];
  return (
    <ExercisePages items={rounds} perPage={5} instruction={t(todo)}>
      {(round) => <div className="rc-paper" dir="ltr">{round.mode === 'target' ? <TargetTask round={round} /> : <StonesTask round={round} />}</div>}
    </ExercisePages>
  );
}

const Box = ({ width = 13, round, children }: { width?: number; round?: boolean; children?: ReactNode }) => (
  <AnswerBox size={9} className={round ? 'rc-paper-sign' : undefined} style={{ '--piece-w': `${width}mm` } as CSSProperties}>{children}</AnswerBox>
);

function StonesTask({ round: { stones, goal, signs, mode } }: { round: StonesRound }) {
  const { n } = useLocale();
  const way = solve(stones, { goal, signs, all: mode === 'twenty-four' }) ?? [];
  return (
    <>
      <div className="rc-paper-task">
        <div className="rc-paper-stones">{stones.map((value, i) => <b key={i}>{n(value)}</b>)}</div>
        <div className="rc-paper-goal">
          <b>{n(goal)}</b>
          <span>{signs.map((sign) => <i key={sign}><SignMark sign={sign} /></i>)}</span>
        </div>
      </div>
      <div className="rc-paper-ways">
        {Array.from({ length: stones.length - 1 }, (_, i) => {
          const step = way[i];
          return (
            <div key={i} className="rc-paper-sum">
              <Box>{step && n(step.a)}</Box>
              {signs.length === 1 ? <i>{SIGN[signs[0]]}</i> : <Box width={9} round>{step && SIGN[step.sign]}</Box>}
              <Box>{step && n(step.b)}</Box><i>=</i><Box width={16}>{step && n(step.result)}</Box>
            </div>
          );
        })}
      </div>
    </>
  );
}

function TargetTask({ round: { rings, arrows, goal, way, seed } }: { round: TargetRound }) {
  const { n } = useLocale();
  const rng = createRng(seed);
  const hits = goal === null ? Array.from({ length: arrows }, (_, i) => spotIn(rng.int(0, rings.length - 1), rings.length, i)) : [];
  const ways = goal === null ? [hits.map(({ ring }) => rings[ring])] : waysTo(goal, arrows, rings).slice(0, way === 'two' ? 2 : 1);
  return (
    <>
      <div className="rc-paper-board">
        <BoardPicture rings={rings} plain />
        <div className="rc-paper-hits">
          {hits.map(({ x, y }, i) => (
            <span key={i} style={{ left: `${((108 + x * 100) / 216) * 100}%`, top: `${((108 + y * 100) / 220) * 100}%` }}><ArrowPicture index={i} /></span>
          ))}
        </div>
      </div>
      <div>
        {ways.map((values, k) => (
          <div key={k} className="rc-paper-sum">
            {values.map((value, i) => <Term key={i} isFirst={i === 0}><Box>{n(value)}</Box></Term>)}
            <i>=</i>
            {goal === null ? <Box width={16}>{n(totalOf(values))}</Box> : <span className="rc-paper-goal"><b>{n(goal)}</b></span>}
          </div>
        ))}
      </div>
    </>
  );
}
const Term = ({ isFirst, children }: { isFirst: boolean; children: ReactNode }) => <>{!isFirst && <i>+</i>}{children}</>;
