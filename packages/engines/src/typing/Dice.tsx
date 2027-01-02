import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { DIGITS, heard, NumberPad, PadStage, useEnding, useKeys, useLater, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { readNumber } from './fall.ts';
import type { DiceRound, TypingConfig } from './logic.ts';
import { Meadow, type MeadowHandle } from './Meadow.tsx';
import { S } from './strings.ts';
import { DiceToy, LANDING } from './toys.tsx';
import { useHints } from './useHints.ts';
import { useTwice } from './useTwice.ts';

/** After so many wrong numbers the dots are counted together. */
const PATIENCE = 2;
/** Milliseconds from one dot to the next. */
const BEAT = 480;

/** Dice come down, and the number of their dots is typed. */
export function DiceGame({ round, env, api }: StageProps<TypingConfig, DiceRound>) {
  const { t, n, lang } = useLocale();
  const { dice, most } = round;
  const isPair = dice.some(({ dots }) => dots.length > 1);
  const totals = dice.map(({ dots }) => dots.reduce((sum, value) => sum + value, 0));
  const meadow = useRef<MeadowHandle>(null);
  const [shown, setShown] = useState<number[]>([]);
  /** The die whose dots get their numbers, how many have one, and whether its key glows afterwards. */
  const [counting, setCounting] = useState<{ index: number; dots: number; glows: boolean } | null>(null);
  /** The 1 of 10, 11 or 12, while the second digit is missing. */
  const [typed, setTyped] = useState('');
  const [found, setFound] = useState(0);
  const [isHeard, setHeard] = useState(false);
  const misses = useRef(new Map<number, number>());
  const isDone = found >= dice.length;
  const isPaused = env.paused || env.reveal || isDone;
  useEnding(isDone, isHeard, env, api);
  const { wait } = useLater(env.held);
  const { remember, isTwice } = useTwice(shown[0]);

  const first = shown[0];
  const sayTotal = (index: number) => api.say(String(totals[index]));
  const count = (index: number, glows: boolean) => {
    setCounting({ index, dots: env.reducedMotion ? totals[index] : 0, glows });
    if (env.reducedMotion) void sayTotal(index);
  };
  useHints(env.hint, first, (index) => count(index, true));

  const isCounting = counting !== null && shown.includes(counting.index) && counting.dots < totals[counting.index];
  const nextDot = useEffectEvent(() => {
    if (!counting) return;
    api.sfx('count');
    setCounting({ ...counting, dots: counting.dots + 1 });
    // Whoever cannot read the number yet hears how many they are.
    if (counting.dots + 1 === totals[counting.index]) void sayTotal(counting.index);
  });
  useEffect(() => {
    if (!isCounting || env.paused) return;
    const timer = setTimeout(nextDot, BEAT / env.speed);
    return () => clearTimeout(timer);
  }, [isCounting, counting, env.paused, env.speed]);

  const press = (digit: string): void | false => {
    if (isPaused || first === undefined || !DIGITS.includes(digit)) return;
    const visible = shown.map((index) => totals[index]);
    // Whoever slipped on the first digit begins again with the second one.
    const number = [typed + digit, digit].find((text) => readNumber(text, visible) !== 'wrong');
    setTyped('');
    if (number === undefined) {
      if (isTwice(digit)) return;
      const slips = (misses.current.get(first) ?? 0) + 1;
      misses.current.set(first, slips);
      if (slips === 1) api.attempt({ question: `dice-${first}`, correct: false });
      if (slips >= PATIENCE) count(first, slips > PATIENCE);
      return false;
    }
    if (readNumber(number, visible) === 'more') return setTyped(number);
    const hit = meadow.current!.find((index) => totals[index] === Number(number))!;
    remember(digit);
    api.attempt({ question: `dice-${hit}`, correct: true });
    api.announce(n(totals[hit]));
    meadow.current!.take(hit);
    setFound(found + 1);
    // First the sound, then the voice.
    const saying = wait(LANDING / env.speed).then(() => sayTotal(hit));
    if (found + 1 === dice.length) void heard(saying, env.speed).then(() => setHeard(true));
  };
  useKeys({ lang, paused: isPaused, signs: 'digits', onSign: press, onDelete: () => setTyped('') });

  const isHelping = counting?.glows && shown.includes(counting.index) && !isCounting;
  return (
    <PadStage
      kind="numbers"
      pad={
        <NumberPad
          shown={most <= 6 ? DIGITS.slice(0, 6) : undefined}
          paused={isPaused}
          glow={isHelping ? String(totals[counting.index])[typed.length] : undefined}
          onKey={press}
          onDelete={isPair ? () => setTyped('') : undefined}
        />
      }
    >
      <Meadow
        ref={meadow}
        round={round}
        env={env}
        api={api}
        aspect={isPair ? 2 : 1}
        marked={counting?.index}
        onShown={setShown}
        onTouch={(index) => !isPaused && count(index, false)}
        labelOf={(index) => t(dice[index].kind === 'domino' ? S.domino : dice[index].dots.length > 1 ? S.pair : S.dots) + `: ${dice[index].dots.map((value) => n(value)).join(' + ')}`}
      >
        {(index) => <DiceToy dice={dice[index]} counted={counting?.index === index ? counting.dots : 0} />}
      </Meadow>
      {typed && (
        <span className="ty-typed" aria-hidden>
          {n(Number(typed))}
          <i />
        </span>
      )}
    </PadStage>
  );
}
