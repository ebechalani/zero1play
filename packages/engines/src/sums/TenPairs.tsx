import { useEffect, useState, type CSSProperties } from 'react';
import { NumberPad, PadStage, useEnding, useMarks, usePress, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { HelpPicture } from './HelpPicture.tsx';
import { twoLeft, type SumsConfig } from './logic.ts';
import { S } from './strings.ts';
import './sums.css';
import './ten.css';
import { Slot, SumPlate, widthOf } from './SumPlate.tsx';
import { isTen, tensIn, type PairsRound } from './ten.ts';
import { useTyping } from './useTyping.ts';

const LOOK = 1600;

/** Two numbers that make ten and have no pair yet. */
function nextPair(numbers: readonly number[], taken: readonly number[]): [number, number] | null {
  for (let i = 0; i < numbers.length; i++)
    for (let j = i + 1; j < numbers.length; j++) if (!taken.includes(i) && !taken.includes(j) && isTen(numbers[i], numbers[j])) return [i, j];
  return null;
}
function allPairs(numbers: readonly number[], first: number[][] = []): number[][] {
  const next = nextPair(numbers, first.flat());
  return next ? allPairs(numbers, [...first, next]) : first;
}

/** Which two make ten? They move together, and then the sum is easy. */
export function TenPairs({ round: { numbers, answer }, env, api }: StageProps<SumsConfig, PairsRound>) {
  const { t, n, lang, spoken } = useLocale();
  const marks = useMarks(env.speed);
  const [chosen, setChosen] = useState<number | null>(null);
  const [found, setFound] = useState<number[][]>([]);
  const [isSolved, setSolved] = useState(false);
  const [isHeard, setHeard] = useState(false);
  useEnding(isSolved, isHeard, env, api);
  useEffect(() => {
    if (!isSolved || env.paused) return;
    const timer = setTimeout(() => setHeard(true), LOOK / env.speed);
    return () => clearTimeout(timer);
  }, [isSolved, env.paused, env.speed]);

  const isShown = isSolved || env.reveal;
  const isAsking = !isShown && !env.paused;
  // Whoever writes the answer at once sees where the tens were.
  const pairs = isShown ? allPairs(numbers, found) : found;
  const taken = pairs.flat();
  const next = isShown ? null : nextPair(numbers, taken);
  const hasTens = next === null;
  const rest = numbers.map((_, i) => i).filter((i) => !taken.includes(i));
  const order = [...taken, ...rest];

  const touch = (i: number, coin: HTMLElement) => {
    if (!isAsking || taken.includes(i)) return;
    api.sfx('pick');
    if (chosen === null) return setChosen(i);
    setChosen(null);
    if (chosen === i) return;
    const correct = isTen(numbers[chosen], numbers[i]);
    api.attempt({ question: `ten-${found.length + 1}`, correct });
    if (!correct) return [chosen, i].forEach((one) => marks.flash(String(one), 'retry'));
    setFound([...found, [chosen, i]]);
    api.sparkle(coin);
    api.announce(t(S.isTen, { a: n(numbers[chosen]), b: n(numbers[i]) }));
  };
  const typing = useTyping({
    lang, speed: env.speed, answer: isAsking ? answer : null,
    onNumber: (value) => {
      const correct = value === answer;
      api.attempt({ question: 'sum', correct });
      if (correct) setSolved(true);
    },
  });

  // Once the tens are found, the sum is written with them.
  const terms = hasTens ? [...pairs.map(() => 10), ...rest.map((i) => numbers[i])] : numbers;
  const words = terms.map((value) => n(value)).join(' + ');
  const parts = pairs.length * 2;
  const placeOf = (i: number) => {
    const at = order.indexOf(i);
    // Friends move close together, and there is some air behind them.
    return at < parts ? at + (at % 2 ? -0.13 : 0.13) : at;
  };
  return (
    <PadStage
      kind="numbers"
      pad={<NumberPad paused={!isAsking} enabled={env.hint >= 2 && hasTens ? twoLeft(answer) : undefined} onKey={typing.press} onDelete={typing.erase} onEnter={typing.enter} />}
    >
      <div className="sm-ten" data-way="pairs" data-still={env.reducedMotion || undefined}>
        <div className="sm-row" role="group" aria-label={t(S.row)} dir="ltr" style={{ '--count': numbers.length } as CSSProperties}>
          {pairs.map(([a], i) => (
            <span key={a} className="sm-pair" style={{ '--at': i * 2 } as CSSProperties}><b>{n(10)}</b></span>
          ))}
          {numbers.map((value, i) => (
            <Coin
              key={i}
              value={value}
              place={placeOf(i)}
              state={taken.includes(i) ? 'ten' : marks.of(String(i)) === 'retry' ? 'no' : chosen === i ? 'chosen' : env.hint >= 2 && next?.includes(i) ? 'glow' : 'here'}
              onPress={(coin) => touch(i, coin)}
            />
          ))}
        </div>
        {env.hint > 0 && !isShown && (
          <HelpPicture
            key={String(hasTens)}
            help={next ? { kind: 'frames', first: numbers[next[0]], second: 0 } : { kind: 'frames', first: tensIn(numbers) * 10, second: answer - tensIn(numbers) * 10 }}
            takes={false}
            isKnown={false}
          />
        )}
        <SumPlate id={String(hasTens)} ems={widthOf([...terms, answer], terms.length)} label={`${words}. ${t(S.hear)}`} onHear={() => void api.say(hasTens ? terms.slice(1).reduce((said, value) => spoken(S.plus, { a: said, b: value }), String(terms[0])) : spoken(S.row))}>
          {terms.map((value, i) => (
            <span key={i}>{i > 0 && <i>+ </i>}<b>{n(value)}</b></span>
          ))}
          <i>=</i>
          <Slot value={isShown ? answer : null} typed={typing.typed} refused={typing.refused} isAsked={hasTens} />
        </SumPlate>
      </div>
    </PadStage>
  );
}

interface CoinProps {
  value: number;
  place: number;
  state: 'here' | 'chosen' | 'glow' | 'no' | 'ten';
  onPress(coin: HTMLElement): void;
}
function Coin({ value, place, state, onPress }: CoinProps) {
  const { t, n } = useLocale();
  const press = usePress<HTMLButtonElement>(onPress);
  return (
    <button
      type="button"
      className="z1-paint sm-coin"
      data-paint={state === 'ten' ? 'leaf' : 'yellow'}
      data-state={state}
      aria-label={state === 'chosen' ? t(S.chosen, { n: n(value) }) : n(value)}
      aria-pressed={state === 'chosen'}
      aria-disabled={state === 'ten' || undefined}
      style={{ '--at': place } as CSSProperties}
      {...press}
    >
      <span><b>{n(value)}</b></span>
    </button>
  );
}
