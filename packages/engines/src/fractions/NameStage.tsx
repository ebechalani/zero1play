import { useRef, useState } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { isEqualName, isSame } from './amounts.ts';
import type { FractionsConfig } from './logic.ts';
import { Frac } from './Numbers.tsx';
import { shownFraction, wholesOf, type NameRound } from './rounds.ts';
import { S } from './strings.ts';
import { Table } from './Table.tsx';
import { useSaidEnding } from './useRound.ts';
import { wayTo, Wheel } from './Wheel.tsx';
import { Whole } from './Whole.tsx';
import { fractionWords, isNamed } from './words.ts';

const range = (count: number) => Array.from({ length: count }, (_, i) => i);

/** Looks at the coloured parts and turns two wheels until they say the same. */
export function NameStage({ config, round, env, api }: StageProps<FractionsConfig, NameRound>) {
  const { t, n, spoken } = useLocale();
  const { look, taste, parts, shown } = round;
  const goal = shownFraction(round);
  const wholes = wholesOf(shown.length, parts);
  const [set, setSet] = useState({ above: 0, below: 1 });
  const [isTouched, setTouched] = useState(false);
  const [misses, setMisses] = useState({ above: 0, below: 0 });
  const [isSolved, setSolved] = useState(false);
  const board = useRef<HTMLDivElement>(null);
  const isOver = isSolved || env.reveal;
  const now = isSolved ? set : env.reveal ? goal : set;
  const isOtherName = isSolved && !isEqualName(set, goal);
  /** The numbers that help to count: the coloured parts for the wheel above, all of them for the one below. */
  const counts = misses.below > 0 && !isOver && set.below !== parts ? 'below' : misses.above > 0 || env.hint > 0 || isOver ? 'above' : null;
  const most = Math.max(6, config.levels[env.difficulty].parts, parts);

  const answer = fractionWords(t, goal);
  const saySolved = () =>
    api.say(isOtherName && isNamed(set) ? spoken(S.sameAs, { one: fractionWords(spoken, goal), other: fractionWords(spoken, set) }) : fractionWords(spoken, goal));
  useSaidEnding(isSolved, answer, saySolved, env, api);

  const turn = (patch: Partial<typeof set>) => {
    setSet({ ...set, ...patch });
    setTouched(true);
    api.sfx('turn');
  };
  const check = () => {
    if (isOver || env.paused) return;
    // Two quarters are one half: both names are right.
    const correct = isSame(set, goal);
    const isBelowRight = correct || set.below === parts;
    const isAboveRight = correct || set.above === goal.above;
    api.attempt({ question: 'below', correct: isBelowRight, quiet: !correct && isBelowRight });
    api.attempt({ question: 'above', correct: isAboveRight, quiet: correct || isAboveRight || !isBelowRight });
    if (!correct) return setMisses({ above: misses.above + Number(!isAboveRight), below: misses.below + Number(!isBelowRight) });
    setSolved(true);
    api.sparkle(board.current);
  };

  const order = [...shown];
  const callsTo = (key: 'above' | 'below') => (env.hint > 1 && !isOver ? wayTo(set[key], goal[key]) : null);
  const numberOf = (part: number) => {
    if (counts === 'above') return order.includes(part) ? n(order.indexOf(part) + 1) : undefined;
    // One whole says how many parts there are. Counting both cakes is the usual mistake.
    return counts === 'below' && part < parts ? n(part + 1) : undefined;
  };
  return (
    <Table
      env={env} kind="name" isAnswer isOver={isOver} isReady={isTouched} onReady={check}
      side={
        <div className="fx-wheels" dir="ltr">
          <Wheel tone="above" label={t(S.above)} value={now.above} max={config.levels[env.difficulty].above ? 16 : most} isStill={env.paused} isRight={isOver} shaken={misses.above} calling={callsTo('above') ?? (!isTouched && !env.paused && env.difficulty === 1 && !isOver ? 'up' : null)} onChange={(above) => turn({ above })} />
          <i className="fx-wheels-line" />
          <Wheel tone="below" label={t(S.below)} value={now.below} min={1} max={most} isStill={env.paused} isRight={isOver} shaken={misses.below} calling={callsTo('below')} onChange={(below) => turn({ below })} />
          {isOtherName && (
            <span className="fx-made" data-right>
              <i>=</i>
              <Frac {...goal} />
            </span>
          )}
          {isOver && <span className="fx-words" lang={env.lang} dir={env.dir}>{fractionWords(t, isNamed(now) ? now : goal)}</span>}
        </div>
      }
    >
      <div ref={board} className="fx-wholes" data-count={wholes}>
        {range(wholes).map((whole) => (
          <div key={whole} className="fx-one">
            <Whole
              look={look} taste={taste} parts={parts}
              label={t(S.picture, { n: n(shown.filter((part) => Math.floor(part / parts) === whole).length), count: n(parts) })}
              isOn={(part) => shown.includes(whole * parts + part)}
              mark={(part) => numberOf(whole * parts + part)}
            />
            {/* Two cakes could also be read as one amount cut into twice as many parts. */}
            {wholes > 1 && <b className="fx-is-one" dir="ltr">= {n(1)}</b>}
          </div>
        ))}
      </div>
    </Table>
  );
}
