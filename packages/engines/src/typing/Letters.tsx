import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { heard, Keyboard, matches, PadStage, useEnding, useKeys, useLater, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { LettersRound, TypingConfig } from './logic.ts';
import { Meadow, type MeadowHandle } from './Meadow.tsx';
import { nameOfSign } from './names.ts';
import { S } from './strings.ts';
import { LANDING, LetterCoin } from './toys.tsx';
import { useHints } from './useHints.ts';
import { useIsNarrow } from './useIsNarrow.ts';
import { useTwice } from './useTwice.ts';
import { fewKeys } from './words.ts';

/** After so many other keys the right one glows by itself. */
const PATIENCE = 2;

/** Letters come down from the sky. Their key lets them pop. */
export function Letters({ config, round, env, api }: StageProps<TypingConfig, LettersRound>) {
  const { t, lang } = useLocale();
  const { signs, glow } = round;
  const meadow = useRef<MeadowHandle>(null);
  /** The things on the screen. The first one is the lowest. */
  const [shown, setShown] = useState<number[]>([]);
  const [helped, setHelped] = useState<number | null>(null);
  const [found, setFound] = useState(0);
  const [isHeard, setHeard] = useState(false);
  const misses = useRef(new Map<number, number>());
  const isDone = found >= signs.length;
  const isPaused = env.paused || env.reveal || isDone;
  useEnding(isDone, isHeard, env, api);
  const { later, wait } = useLater(env.held);
  const isNarrow = useIsNarrow();
  const { remember, isTwice } = useTwice(shown[0]);

  const name = (index: number) => nameOfSign(signs[index], lang);
  const isAlone = round.together === 1;
  // One letter at a time introduces itself. Many at once would only talk across each other.
  const newest = isAlone ? shown[0] : undefined;
  // Not across the sound of the one before, and not at all when it was found already.
  const greet = useEffectEvent((index: number) => later(() => void api.say(name(index)), found > 0 ? LANDING / env.speed : 0));
  useEffect(() => {
    if (newest !== undefined) return greet(newest);
  }, [newest]);

  const first = shown[0];
  const target = helped !== null && shown.includes(helped) ? helped : glow ? first : undefined;
  const help = useEffectEvent((index: number) => {
    setHelped(index);
    void api.say(name(index));
  });
  useHints(env.hint, first, help);

  const press = (sign: string): void | false => {
    if (isPaused || first === undefined) return;
    const hit = meadow.current!.find((index) => matches(sign, signs[index]));
    if (hit === undefined) {
      if (isTwice(sign)) return;
      const count = (misses.current.get(first) ?? 0) + 1;
      misses.current.set(first, count);
      // Small children try many keys. One of them is enough for the report.
      if (count === 1) api.attempt({ question: `letter-${first}`, correct: false });
      if (count >= PATIENCE) setHelped(first);
      return false;
    }
    remember(sign);
    api.attempt({ question: `letter-${hit}`, correct: true });
    api.announce(name(hit));
    meadow.current!.take(hit);
    setFound(found + 1);
    const isLast = found + 1 === signs.length;
    // First the sound, then the voice.
    const saying = isAlone && !isLast ? null : wait(LANDING / env.speed).then(() => api.say(name(hit)));
    if (isLast) void heard(saying, env.speed).then(() => setHeard(true));
  };
  useKeys({ lang, paused: isPaused, signs: 'letters', onSign: press });

  return (
    <PadStage
      kind="keyboard"
      pad={
        <Keyboard
          layout={config.layout}
          accents={false}
          shown={isNarrow && env.difficulty === 1 ? fewKeys(signs, lang) : undefined}
          letterCase={config.levels[env.difficulty].capitals === 'upper' ? 'upper' : 'lower'}
          paused={isPaused}
          glow={target === undefined ? undefined : signs[target].toLowerCase()}
          onKey={press}
        />
      }
    >
      <Meadow
        ref={meadow}
        round={round}
        env={env}
        api={api}
        marked={helped}
        onShown={setShown}
        onTouch={(index) => {
          if (isPaused) return;
          setHelped(index);
          void api.say(name(index));
        }}
        labelOf={(index) => t(S.letter, { letter: signs[index] })}
      >
        {(index) => <LetterCoin sign={signs[index]} />}
      </Meadow>
    </PadStage>
  );
}
