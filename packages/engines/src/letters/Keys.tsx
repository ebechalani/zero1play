import { useMemo, useRef } from 'react';
import { ACCENTS, ALPHABET, Keyboard, PadStage, plainSign, useKeys, useStageSize, type StageProps } from '@zero1/engine-sdk';
import type { Lang } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Board, emsOf, PictureButton, tallOf } from './Board.tsx';
import type { LettersConfig, MissingRound } from './logic.ts';
import { planBoard } from './room.ts';
import { partsOf } from './shape.ts';
import { S } from './strings.ts';
import { useFill } from './useFill.ts';
import { useMeasure } from './useMeasure.ts';
import { areKin, fits, lettersOf } from './words.ts';

/** The key for a letter of a word. A letter that has none is written with its simple form. */
export function keyFor(sign: string, lang: Lang): string {
  const keys = [...ALPHABET[lang], ...ACCENTS[lang]];
  return keys.find((key) => key === plainSign(sign)) ?? keys.find((key) => fits(key, sign)) ?? sign;
}
/** A handful of keys: the right one, and every fifth letter of the alphabet. */
export const fewKeys = (sign: string, lang: Lang) => [keyFor(sign, lang), ...ALPHABET[lang].filter((letter, i) => i % 5 === sign.charCodeAt(0) % 5 && !areKin(letter, sign))];

/** A word with several gaps, and the whole keyboard to fill them. */
export function Keys({ round, env, api }: StageProps<LettersConfig, MissingRound>) {
  const { t, lang } = useLocale();
  const { gaps } = round;
  const letters = useMemo(() => lettersOf(t(round.word)), [round.word, t]);
  const fill = useFill({ env, api, resourceId: round.resourceId, letters, gaps, isWord: false, slips: 1, isAnyOrder: true });
  const { filled, next, isPaused } = fill;

  /** لا is one key and two letters. */
  const write = (key: string): void | false => {
    const places = [...key].map((sign) => {
      const at = fill.placeOf(sign, false);
      if (at !== undefined) fill.accept(at);
      return at;
    });
    if (places.some((at) => at !== undefined)) return;
    fill.refuse([...key][0]);
    return false;
  };
  useKeys({ lang, paused: isPaused, signs: 'letters', onSign: write });

  const wanted = next === undefined || isPaused ? undefined : letters[next].sign;
  const box = useRef<HTMLDivElement>(null);
  const size = useStageSize(box);
  const measure = useMeasure();
  const plan = planBoard(size, { ems: emsOf(partsOf(letters, gaps), lang, measure), tiles: 0, tall: tallOf(lang), scale: env.scale });
  return (
    <PadStage
      kind="keyboard"
      pad={
        <Keyboard
          paint="leaf" paused={isPaused} onKey={write}
          enabled={wanted !== undefined && env.hint > 0 ? fewKeys(wanted, lang) : undefined}
          glow={wanted !== undefined && env.hint > 1 ? keyFor(wanted, lang) : undefined}
        />
      }
    >
      <div ref={box} className="le-table" data-beside={plan.isBeside || undefined} style={{ gap: plan.gap }}>
        {size.width > 0 && (
          <>
            <PictureButton resource={fill.resource} size={plan.picture} isHappy={fill.isDone} onPress={() => void fill.speak()} />
            <Board
              letters={letters} wells={gaps} filled={filled} next={isPaused ? undefined : next} shake={fill.shake} lang={lang} size={plan.letter} isWhole={fill.isWhole} label={t(S.word)}
              faint={(at) => env.hint > 1 && at === next}
            />
          </>
        )}
      </div>
    </PadStage>
  );
}
