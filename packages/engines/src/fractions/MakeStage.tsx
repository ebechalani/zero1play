import { useRef, useState } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { isEqualName } from './amounts.ts';
import type { FractionsConfig } from './logic.ts';
import { Frac, Goal } from './Numbers.tsx';
import { wantedParts, wholesOf, type MakeRound } from './rounds.ts';
import { S } from './strings.ts';
import { Table } from './Table.tsx';
import { pitchOf, useSaidEnding, useSaidTask } from './useRound.ts';
import { Whole } from './Whole.tsx';
import { fractionWords } from './words.ts';

const range = (count: number) => Array.from({ length: count }, (_, i) => i);

/** Colours as many parts of a cake as the fraction says. Any parts will do. */
export function MakeStage({ round, env, api }: StageProps<FractionsConfig, MakeRound>) {
  const { t, n, spoken } = useLocale();
  const { ask, parts, look, taste } = round;
  const wanted = wantedParts(round);
  const wholes = wholesOf(wanted, parts);
  const all = range(wholes * parts);
  const [on, setOn] = useState<ReadonlySet<number>>(new Set());
  const [misses, setMisses] = useState(0);
  const [isSolved, setSolved] = useState(false);
  const board = useRef<HTMLDivElement>(null);
  const isOver = isSolved || env.reveal;
  const shown = env.reveal && !isSolved ? new Set(all.slice(0, wanted)) : on;
  const made = { above: shown.size, below: parts };
  const isOtherName = !isEqualName(ask, made);
  /** After a mistake the picture tells what it is so far, as the light bulb does. */
  const help = Math.max(env.hint, Math.min(misses, 1));

  const words = fractionWords(t, ask);
  const both = t(S.sameAs, { one: words, other: fractionWords(t, { above: wanted, below: parts }) });
  const say = () => api.say(fractionWords(spoken, ask));
  useSaidTask(say, env);
  useSaidEnding(
    isSolved,
    isOtherName ? both : words,
    () => (isOtherName ? api.say(spoken(S.sameAs, { one: fractionWords(spoken, ask), other: fractionWords(spoken, made) })) : say()),
    env, api,
  );

  const press = (part: number) => {
    if (isOver || env.paused) return;
    const next = new Set(on);
    if (!next.delete(part)) next.add(part);
    setOn(next);
    api.note(pitchOf(next.size), { instrument: 'marimba', seconds: 0.4 });
    api.announce(t(S.picture, { n: n(next.size), count: n(all.length) }));
  };
  const check = () => {
    if (on.size === 0) {
      // Nothing has a colour yet. That is no answer, so the cake only shows itself.
      board.current!.animate([{ transform: 'none' }, { transform: 'scale(1.04) rotate(-1.5deg)' }, { transform: 'rotate(1.5deg)' }, { transform: 'none' }], { duration: 420 / env.speed });
      return api.sfx('bump');
    }
    const correct = on.size === wanted;
    api.attempt({ question: 'parts', correct });
    if (!correct) return setMisses(misses + 1);
    setSolved(true);
    api.sparkle(board.current);
  };

  // The second hint: these still need a colour, or have one too many.
  const free = all.filter((part) => on.has(part) === (on.size > wanted));
  const calling = new Set(env.hint > 1 && !isOver ? free.slice(0, Math.abs(wanted - on.size)) : on.size === 0 && env.difficulty === 1 && !env.paused && !isOver ? [0] : []);
  const isTold = isOver ? isOtherName : help > 0 && on.size > 0;
  /** Whoever asks before the first colour sees into how many parts it is cut. */
  const countsParts = help > 0 && on.size === 0 && !isOver;
  const order = [...shown].sort((a, b) => a - b);

  return (
    <Table
      env={env} kind="make" isOver={isOver} isReady={on.size > 0} onReady={check}
      side={
        <>
          <Goal label={t(S.sayIt, { name: words })} words={words} onHear={say}>
            <Frac {...ask} />
            {isTold && (
              <span className="fx-made" data-right={isOver || undefined} key={misses}>
                {isOver && <i>=</i>}
                <Frac {...made} />
              </span>
            )}
          </Goal>
        </>
      }
    >
      <div ref={board} className="fx-wholes" data-count={wholes}>
        {range(wholes).map((whole) => (
          <Whole
            key={whole} look={look} taste={taste} parts={parts}
            label={wholes > 1 ? t(S.whole, { n: n(whole + 1) }) : words}
            isOn={(part) => shown.has(whole * parts + part)}
            isCalling={(part) => calling.has(whole * parts + part)}
            mark={(part) => (countsParts ? n(part + 1) : isTold && shown.has(whole * parts + part) ? n(order.indexOf(whole * parts + part) + 1) : undefined)}
            onPress={isOver ? undefined : (part) => press(whole * parts + part)}
          />
        ))}
      </div>
    </Table>
  );
}
