// A row in which every card has one place. It knows what lies where, and says, sounds and shows what happens.
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { heard, useMarks, type Drop, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { enter, fly, hop } from './moves.ts';
import { S } from './strings.ts';

export const cardId = (index: number) => `card-${index}`;
export const placeId = (index: number) => `place-${index}`;
const indexOf = (id: string) => Number(id.split('-')[1]);

/** A scale, one step for every place of the row. */
const SCALE = [60, 62, 64, 65, 67, 69, 71, 72];
/** Milliseconds: before the first card is shown and before the others, and from one tone of the song to the next. */
const REVEAL = [300, 620];
const SONG = { before: 500, step: 190 };

interface RowOptions {
  table: RefObject<HTMLDivElement | null>;
  /** Cards in the right order. */
  count: number;
  given: number;
  nameOf(index: number): string;
  /** From high to low, as the numbers go. */
  down?: boolean;
  /** Whether a whole row is played as a tune. */
  sings: boolean;
  /** Whether there is something to see already. */
  isReady: boolean;
  env: StageEnv;
  api: StageApi;
}

export function useRow({ table, count, given, nameOf, down = false, sings, isReady, env, api }: RowOptions) {
  const { t, n } = useLocale();
  const marks = useMarks(env.speed);
  const [filled, setFilled] = useState<readonly number[]>(() => Array.from({ length: given }, (_, i) => i));
  const [isSung, setIsSung] = useState(false);
  const places = Array.from({ length: count }, (_, i) => i);
  const next = places.find((place) => !filled.includes(place));
  const isWhole = next === undefined;

  const sound = (place: number) => api.note(SCALE[down ? count - 1 - place : place], { instrument: 'marimba', seconds: 0.7, volume: 0.8 });

  const drop = ({ pieceId, targetId, target }: Drop) => {
    const [card, place] = [indexOf(pieceId), indexOf(targetId)];
    api.attempt({ question: targetId, correct: card === place });
    if (card !== place) {
      api.announce(t(S.lookAgain, { name: nameOf(card) }));
      return false;
    }
    sound(place);
    api.sparkle(target);
    marks.flash(cardId(card), 'correct');
    api.announce(t(S.placeOf, { n: n(place + 1), name: nameOf(card) }));
    setFilled([...filled, place]);
  };

  /* The answer: the cards fly into their places by themselves, one after the other. */
  const start = useRef<{ card: number; from: DOMRect | undefined }>(null);
  const showNext = useEffectEvent(() => {
    start.current = { card: next!, from: table.current?.querySelector(`[data-piece="${cardId(next!)}"]`)?.getBoundingClientRect() };
    setFilled([...filled, next!]);
  });
  useEffect(() => {
    if (!env.reveal || isWhole) return;
    const timer = setTimeout(() => showNext(), REVEAL[start.current ? 1 : 0] / env.speed);
    return () => clearTimeout(timer);
  }, [env.reveal, env.speed, isWhole, filled]);
  useLayoutEffect(() => {
    if (!start.current || !table.current) return;
    const { card, from } = start.current;
    fly(from, table.current.querySelector(`[data-target] [data-piece="${cardId(card)}"]`)?.parentElement ?? null, env);
    // Only once for every card, whatever else changes.
  }, [filled]);

  /** What the glow shows, for those who listen. */
  const tellNext = useEffectEvent(() => next !== undefined && api.announce(t(S.next, { name: nameOf(next) })));
  useEffect(() => {
    if (env.hint > 1) tellNext();
  }, [env.hint]);

  /** Every card of a whole row hops and sounds, one after the other.  */
  const sing = useEffectEvent((place: number) => {
    sound(place);
    hop(table.current?.querySelectorAll('[data-place-index]')[place], env);
  });
  useEffect(() => {
    if (!isWhole || env.reveal || !sings) return;
    const timers = Array.from({ length: count }, (_, place) => setTimeout(() => sing(place), (SONG.before + place * SONG.step) / env.speed));
    let isGone = false;
    const end = new Promise((done) => timers.push(setTimeout(done, (SONG.before + count * SONG.step) / env.speed)));
    void heard(end, env.speed).then(() => !isGone && setIsSung(true));
    return () => {
      isGone = true;
      timers.forEach(clearTimeout);
    };
  }, [isWhole, sings, count, env.reveal, env.speed]);

  const begin = useEffectEvent(() => enter(table.current!, env));
  useLayoutEffect(() => {
    if (isReady) begin();
  }, [isReady]);

  /** One tap is enough: the card belongs to the place that is waiting. */
  const placeFor = () => (next === undefined ? null : placeId(next));
  /** After the first hint only a few cards are left to choose from. */
  const isDim = (card: number) => env.hint > 0 && next !== undefined && !env.reveal && !places.filter((place) => !filled.includes(place)).slice(0, 3).includes(card);

  /** A card that lies in its place still answers a touch. */
  const touch = (place: number) => {
    if (env.paused || env.reveal || isWhole || !filled.includes(place)) return;
    sound(place);
    hop(table.current?.querySelectorAll('[data-place-index]')[place], env);
  };

  return { touch, marks, filled, next, places, isWhole, isSung, drop, placeFor, isDim, labelOf: (place: number) => t(S.place, { n: n(place + 1) }) };
}
