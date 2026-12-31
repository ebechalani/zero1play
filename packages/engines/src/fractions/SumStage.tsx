import { useRef, useState } from 'react';
import { usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { splitTenths } from './amounts.ts';
import { barLength, PileView } from './Bars.tsx';
import { DecimalWheels, useDecimalWheels } from './DecimalWheels.tsx';
import type { FractionsConfig } from './logic.ts';
import { Decimal } from './Numbers.tsx';
import { resultOf, type SumRound } from './rounds.ts';
import { rowsOf, stepsOf, tenthsIn, type Pile } from './steps.ts';
import { S } from './strings.ts';
import { Table } from './Table.tsx';
import { pitchOf, useSaidEnding } from './useRound.ts';
import { tenthsWords } from './words.ts';

/** Puts two numbers together or takes one away, with real slices. Whoever knows the answer may say it at once. */
export function SumStage({ config, round, env, api }: StageProps<FractionsConfig, SumRound>) {
  const { t, n, spoken } = useLocale();
  const { sign, a, b } = round;
  const isPlus = sign === 'plus';
  const steps = stepsOf(round);
  const [at, setAt] = useState(0);
  const board = useRef<HTMLDivElement>(null);
  const result = resultOf(round);
  const wheels = useDecimalWheels({ answer: result, env, api, onRight: () => api.sparkle(board.current!.querySelector('.fx-pile')) });
  const { isSolved, isOver } = wheels;
  useSaidEnding(isSolved, tenthsWords(t, result), () => api.say(tenthsWords(spoken, result)), env, api);

  // When it is over, everybody can see that it is right.
  const step = steps[isOver ? steps.length - 1 : at];
  const isDone = at === steps.length - 1;
  const move = usePress<HTMLButtonElement>(() => {
    if (isOver || env.paused) return;
    if (isDone) return api.sfx('bump');
    const { did, main, other } = steps[at + 1];
    setAt(at + 1);
    const { wholes, slices } = splitTenths(tenthsIn(main));
    api.announce(t(S.bars, { n: n(wholes), count: n(slices) }));
    if (did === 'full') {
      api.sfx('collect');
      api.sparkle(board.current!.querySelector('.fx-pile'));
    } else if (did === 'cut') api.sfx('open');
    else api.note(did === 'whole' ? 60 : pitchOf((isPlus ? main : other).loose.length), { instrument: 'marimba', seconds: 0.4 });
  });

  const { width, height } = useStageSize(board);
  const mainRows = rowsOf(steps.map(({ main }) => main));
  const otherRows = rowsOf(steps.map(({ other }) => other));
  // One above the other, or side by side: whichever gives longer bars.
  const below = barLength(mainRows + otherRows, { width: width - 40, height: height - 96 });
  const beside = barLength(Math.max(mainRows, otherRows), { width: (width - 110) / 2, height: height - 40 });
  const isBeside = beside > below;
  const length = Math.max(beside, below);
  const isCalling = !isOver && !isDone && !env.paused && (env.hint > 0 || wheels.isHelped || (at === 0 && env.difficulty === 1));
  const isCounted = (wheels.isHelped && isDone) || isOver;
  const labelOf = (pile: Pile) => {
    const { wholes, slices } = splitTenths(tenthsIn(pile));
    return t(S.bars, { n: n(wholes), count: n(slices) });
  };
  /** The slices go from here: the second number of a plus, or what there is of a minus. */
  const source = isPlus ? 'other' : 'main';
  const pileIn = (where: 'main' | 'other') => {
    const view = (
      <PileView
        pile={step[where]} length={length} hasTray={where === 'main' ? step.main.wholes.length < mainRows : isPlus && step.other.wholes.length < otherRows}
        ghosts={where === 'other' && !isPlus ? splitTenths(b) : undefined} isCounted={isCounted && where === 'main'}
      />
    );
    return where === source ? (
      <button type="button" className="fx-tray fx-move" data-where={where} data-calling={isCalling || undefined} data-empty={(isPlus && isDone) || undefined} aria-label={`${labelOf(step[where])}. ${t(S.moveOver)}`} disabled={isOver} {...move}>{view}</button>
    ) : (
      <div className="fx-tray" data-where={where} role="img" aria-label={labelOf(step[where])}>{view}</div>
    );
  };
  return (
    <Table
      env={env} kind="sum" isAnswer isOver={isOver} isReady={wheels.isTouched} onReady={wheels.check}
      side={
        <>
          <span className="fx-sum" dir="ltr">
            <Decimal tenths={a} /> <i>{isPlus ? '+' : '−'}</i> <Decimal tenths={b} tone={isPlus ? 'b' : 'a'} /> <i>=</i>
          </span>
          <DecimalWheels wheels={wheels} most={config.levels[env.difficulty].wholes} env={env} />
        </>
      }
    >
      <div ref={board} className="fx-lay fx-piles" data-beside={isBeside || undefined}>
        {length > 0 && (
          <>
            {pileIn('main')}
            <span className="fx-piles-sign" aria-hidden>{isPlus ? '+' : '−'}</span>
            {pileIn('other')}
          </>
        )}
      </div>
    </Table>
  );
}
