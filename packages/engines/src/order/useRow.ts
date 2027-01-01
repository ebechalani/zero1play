// A row in which every card has one place. It knows what lies where, and says, sounds and shows what happens.
import { useEffect, useEffectEvent, useLayoutEffect, useState, type RefObject } from 'react';
import type { LocalizedText } from '@zero1/core';
import { useLater, useMarks, type Drop, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { cardId, enter, hop, placeId } from './moves.ts';
import { S } from './strings.ts';
import { useAnswer } from './useAnswer.ts';
import { brightOf, useHint } from './useHint.ts';

const indexOf = (id: string) => Number(id.split('-')[1]);

/** A scale, one step for every place of the row. */
const SCALE = [60, 62, 64, 65, 67, 69, 71, 72];
/** Milliseconds: a moment before the song, from one tone to the next, and a moment after the last one. */
const SONG = { before: 500, step: 190, after: 800 };
/** So long the last name may take before the song begins all the same. */
const LAST_NAME = 4000;

interface RowOptions {
  table: RefObject<HTMLDivElement | null>;
  /** Cards in the right order. */
  count: number;
  given: number;
  nameOf(index: number): string;
  /** From high to low, as the numbers go. */
  down?: boolean;
  /** What a voice says about a card that is shown by a hint. */
  tellOf(index: number): LocalizedText | string;
  /** What the first hint asks for, when `before` is the last card that lies in the row. */
  ask(before: number | undefined): LocalizedText | string;
  /** The whole row in words, for the shown solution. */
  aloud?: string;
  /** What a voice is saying now. The song does not cut it off. */
  saying?: RefObject<Promise<unknown> | null>;
  /** Whether a whole row is played as a tune. */
  sings: boolean;
  /** Whether there is something to see already. */
  isReady: boolean;
  env: StageEnv;
  api: StageApi;
}

export function useRow({ table, count, given, nameOf, tellOf, ask, aloud, saying, down = false, sings, isReady, env, api }: RowOptions) {
  const { t, n } = useLocale();
  const marks = useMarks(env.speed);
  const { later, wait } = useLater(env.held);
  /** What the child has placed. */
  const [placed, setPlaced] = useState<readonly number[]>(() => Array.from({ length: given }, (_, i) => i));
  const [isSung, setIsSung] = useState(false);
  const places = Array.from({ length: count }, (_, i) => i);
  const missing = places.filter((place) => !placed.includes(place));
  const isWhole = missing.length === 0;

  const sound = (place: number) => api.note(SCALE[down ? count - 1 - place : place], { instrument: 'marimba', seconds: 0.7, volume: 0.8 });
  const shown = useAnswer({ table, missing, env, onBegin: () => aloud && void api.say(aloud), onStep: sound });
  const filled = [...placed, ...missing.slice(0, shown)];
  const next = missing[shown];

  const drop = ({ pieceId, targetId, target }: Drop) => {
    const [card, place] = [indexOf(pieceId), indexOf(targetId)];
    // A right card has a tone of its own. Another sound on top of it would only be noise.
    api.attempt({ question: targetId, correct: card === place, quiet: card === place });
    if (card !== place) {
      api.announce(t(S.lookAgain, { name: nameOf(card) }));
      return false;
    }
    api.mascot('happy', 1300);
    sound(place);
    api.sparkle(target);
    marks.flash(cardId(card), 'correct');
    api.announce(t(S.placeOf, { n: n(place + 1), name: nameOf(card) }));
    setPlaced([...placed, place]);
  };

  const glows = useHint({
    done: placed.length,
    isWhole,
    question: ask(missing[0] > 0 ? missing[0] - 1 : undefined),
    answer: isWhole ? '' : tellOf(missing[0]),
    told: isWhole ? '' : t(S.next, { name: nameOf(missing[0]) }),
    env,
    api,
  });

  const answer = (place: number) => {
    sound(place);
    hop(table.current?.querySelectorAll('[data-place-index]')[place], env);
  };
  /** When the last name was heard, every card of a whole row hops and sounds, one after the other. */
  const sing = useEffectEvent(async (isGone: () => boolean) => {
    const { speed } = env;
    await Promise.race([Promise.all([saying?.current, wait(SONG.before / speed)]), wait(LAST_NAME)]);
    if (isGone()) return;
    places.forEach((place) => later(() => !isGone() && answer(place), (place * SONG.step) / speed));
    await wait((count * SONG.step + SONG.after) / speed);
    if (!isGone()) setIsSung(true);
  });
  useEffect(() => {
    if (!isWhole || !sings) return;
    let isGone = false;
    void sing(() => isGone);
    return () => {
      isGone = true;
    };
  }, [isWhole, sings]);

  const begin = useEffectEvent(() => enter(table.current!, env));
  useLayoutEffect(() => {
    if (isReady) begin();
  }, [isReady]);

  /** One tap is enough: the card belongs to the place that is waiting. */
  const placeFor = () => (next === undefined ? null : placeId(next));
  /** After the first hint only a few cards are left to choose from. */
  const isDim = (card: number) => env.hint > 0 && !isWhole && !env.reveal && !missing.slice(0, brightOf(missing.length)).includes(card);

  /** A card that lies in its place still answers a touch. */
  const touch = (place: number) => {
    if (env.paused || env.reveal || isWhole || !filled.includes(place)) return;
    answer(place);
  };

  return { touch, glows: (card: number) => glows && card === next, marks, filled, next, places, isWhole, isSung, drop, placeFor, isDim, labelOf: (place: number) => t(S.place, { n: n(place + 1) }) };
}
