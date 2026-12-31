// What happens in a round: the train stands in the station, leaves, and is built again.
import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';
import { showPace, useEnding, type Drop, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { askedIn, instructionOf, orderOf, type TrainRound } from './logic.ts';
import { chuff, click, couple, fly, hop, whistle } from './moves.ts';
import { S } from './strings.ts';

/**
 * - `look`: the train stands there for as long as the child wants  - `leaving`: it drives away
 * - `build`: the shed is open  - `peek`: the train is back for a moment
 */
export type Phase = 'look' | 'leaving' | 'build' | 'peek';

/** Milliseconds. As in train.css: how long a train needs to come and to go. */
const COME = 800;
const GO = 1150;
/** So long the train stands there again: a long one needs more time than a short one. */
const PEEK = { least: 3000, wagon: 700 };
/** Until the first wagon is shown in the answer, and from one to the next. */
const REVEAL = { before: 500, step: 800 };
/** The whole train hops from the front to the end, and then it leaves. */
const PARADE = { before: 550, step: 170 };
/** After an answer about neighbours there is a moment before the next question. */
const NEXT_QUESTION = 1000;
/** Every wagon of the parade has a tone. */
const SCALE = [60, 64, 67, 72, 76, 79, 84, 88];

const THEN = { same: S.thenSame, backwards: S.thenBackwards, neighbours: S.thenNeighbours };

export const placeId = (place: number) => `place-${place}`;
const placeOf = (id: string) => Number(id.split('-')[1]);

interface TrainOptions {
  round: TrainRound;
  /** The wagons carry pictures of the library, so there is something to revise later. */
  hasPictures: boolean;
  table: RefObject<HTMLElement | null>;
  nameOf(id: string): string;
  sayName(id: string): void;
  env: StageEnv;
  api: StageApi;
}

export function useTrain({ round, hasPictures, table, nameOf, sayName, env, api }: TrainOptions) {
  const { t, n, lang } = useLocale();
  const { task, train, steps } = round;
  const { speed, reducedMotion, paused, reveal, hint } = env;
  const order = orderOf(round);
  const asked = askedIn(round);
  const [phase, setPhase] = useState<Phase>('look');
  const [filled, setFilled] = useState<readonly number[]>([]);
  const [isDriving, setIsDriving] = useState(false);
  const [isGone, setIsGone] = useState(false);
  const open = asked.filter((place) => !filled.includes(place));
  const waiting = open[0];
  const isWhole = open.length === 0;
  const isBuilding = phase === 'build' || reveal;
  const mayTouch = !paused && !reveal;
  const ahead = env.dir === 'rtl' ? 1 : -1;

  const wagonAt = (layer: 'model' | 'ours', place: number) => table.current?.querySelector<HTMLElement>(`[data-layer="${layer}"] [data-wagon="${place}"]`);
  const names = (ids: readonly string[]) => ids.map(nameOf).join(lang === 'ar' ? '، ' : ', ');

  /* ---------- Coming and going ---------- */

  /** Stops what sounds one after the other: puffs, or the tones of the wagons. Only one of them is heard at a time. */
  const sounds = useRef<() => void>(undefined);
  useEffect(() => () => sounds.current?.(), [paused]);
  const depart = () => {
    whistle(api.note);
    sounds.current?.();
    sounds.current = chuff(api.note, speed);
  };
  const leave = () => {
    depart();
    setPhase('leaving');
  };
  /** The signal: green lets the train go, and later it brings the train back for a moment. */
  const signal = () => {
    if (!mayTouch || isWhole) return;
    if (phase === 'look') leave();
    else if (phase === 'build') peek();
  };
  const peek = () => {
    api.sfx('whoosh');
    setPhase('peek');
  };

  const isFirstTime = useRef(true);
  const arrive = useEffectEvent(() => {
    setPhase('build');
    if (!isFirstTime.current) return;
    isFirstTime.current = false;
    api.announce(t(S.gone));
    ask();
  });
  const leaveNow = useEffectEvent(leave);
  useEffect(() => {
    // Nobody can look while a menu lies above the game, so then the time does not run.
    if (reveal || paused) return;
    if (phase === 'leaving') {
      const timer = setTimeout(() => arrive(), (reducedMotion ? 150 : GO) / speed);
      return () => clearTimeout(timer);
    }
    if (phase === 'peek') {
      const timer = setTimeout(() => leaveNow(), ((reducedMotion ? 0 : COME) + Math.max(PEEK.least, PEEK.wagon * train.length)) / speed);
      return () => clearTimeout(timer);
    }
  }, [phase, reveal, paused, reducedMotion, speed, train.length]);

  /* ---------- What is said ---------- */

  const step = steps[filled.length];
  const ask = () => {
    if (task === 'backwards') void api.say(t(S.backwards));
    if (task !== 'neighbours' || !step) return;
    void api.say(t(step.place > step.clue ? S.behind : S.before));
    hop(wagonAt('ours', step.clue), env);
  };
  const begin = useEffectEvent(() => {
    if (round.isNew) void api.say(instructionOf(task));
    api.announce(t(S.stands, { names: names(train) }));
  });
  useEffect(() => begin(), []);

  const askNext = useEffectEvent(ask);
  const asksAgain = task === 'neighbours' && filled.length > 0 && !isWhole && !reveal;
  useEffect(() => {
    if (!asksAgain || paused) return;
    const timer = setTimeout(() => askNext(), NEXT_QUESTION / speed);
    return () => clearTimeout(timer);
  }, [asksAgain, paused, filled.length, speed]);

  /* ---------- Building ---------- */

  const drop = ({ pieceId, targetId, target }: Drop) => {
    const place = placeOf(targetId);
    const correct = order[place] === pieceId;
    api.attempt({ question: targetId, correct, ...(hasPictures && { resourceId: order[place] }) });
    if (!correct) {
      api.announce(t(S.notHere, { name: nameOf(pieceId) }));
      return false;
    }
    put(place);
    api.sparkle(target);
    api.announce(`${t(S.fits, { n: n(place + 1), name: nameOf(pieceId) })}${open.length === 1 ? ` ${t(S.whole)}` : ''}`);
  };
  const put = (place: number) => {
    click(api.note);
    setFilled([...filled, place]);
    couple(table.current?.querySelector('[data-layer="ours"] [data-engine]'), env, ahead);
  };

  /** Everything on the rails answers a touch. */
  const touch = (layer: 'model' | 'ours', place: number, id: string | null) => {
    if (!mayTouch || isWhole) return;
    hop(wagonAt(layer, place), env);
    if (id) sayName(id);
    else api.note(48, { instrument: 'handdrum', seconds: 0.2, volume: 0.7 });
  };
  const greet = (engine: Element) => {
    if (!mayTouch) return;
    hop(engine, env);
    whistle(api.note);
  };

  /* ---------- Help ---------- */

  const parade = (layer: 'model' | 'ours') => {
    sounds.current?.();
    const timers = train.map((_, place) =>
      setTimeout(() => {
        hop(wagonAt(layer, place), env);
        api.note(SCALE[place], { instrument: 'marimba', seconds: 0.5, volume: 0.7 });
      }, (place * PARADE.step) / speed),
    );
    sounds.current = () => timers.forEach(clearTimeout);
  };
  const assist = useEffectEvent(() => {
    if (phase === 'look') {
      if (hint > 1) return leave();
      return parade('model');
    }
    // Also when it has only just left. A train that is back already shows where to look.
    if (hint === 1) return phase === 'peek' ? parade('model') : peek();
    if (hint > 1 && waiting !== undefined) api.announce(t(S.next, { n: n(waiting + 1), name: nameOf(order[waiting]) }));
  });
  useEffect(() => {
    if (hint > 0) assist();
  }, [hint]);

  /** The answer: the wagons fly to their places, one after the other. */
  const flight = useRef<{ place: number; from: DOMRect | undefined }>(null);
  const pace = showPace(asked.length, REVEAL.step / speed);
  const showNext = useEffectEvent(() => {
    flight.current = { place: waiting, from: table.current?.querySelector(`[data-piece="${order[waiting]}"]`)?.getBoundingClientRect() };
    put(waiting);
  });
  useEffect(() => {
    if (!reveal || paused || isWhole) return;
    const timer = setTimeout(() => showNext(), filled.length === 0 ? REVEAL.before : pace);
    return () => clearTimeout(timer);
  }, [reveal, paused, isWhole, filled.length, pace]);
  const land = useEffectEvent(() => {
    if (!flight.current) return;
    fly(flight.current.from, wagonAt('ours', flight.current.place) ?? null, { ...env, speed: 1 }, pace * 0.75);
    flight.current = null;
  });
  useEffect(() => land(), [filled]);

  /* ---------- The end ---------- */

  const celebrate = useEffectEvent(() => parade('ours'));
  const driveOff = useEffectEvent(() => {
    depart();
    setIsDriving(true);
  });
  useEffect(() => {
    if (!isWhole || reveal || paused || isGone) return;
    const timers = isDriving
      ? [setTimeout(() => setIsGone(true), (reducedMotion ? 900 : GO) / speed)]
      : [setTimeout(() => celebrate(), PARADE.before / speed), setTimeout(() => driveOff(), (PARADE.before + (train.length + 1) * PARADE.step) / speed)];
    return () => timers.forEach(clearTimeout);
  }, [isWhole, reveal, paused, isDriving, isGone, reducedMotion, speed, train.length]);
  useEnding(isWhole, isGone, env, api);

  /** Which wagon stands at a place of our train: its id, `covered`, or nothing yet. */
  const standsAt = (place: number): string | null => {
    if (filled.includes(place) || isWhole) return order[place];
    if (task !== 'neighbours') return null;
    if (place === step?.place) return null;
    return steps.slice(0, filled.length + 1).some(({ clue }) => clue === place) ? order[place] : 'covered';
  };

  /** What the voice says stands on the sign as well, unless the instruction beside the friend says it already. */
  const signText = (): string | null => {
    if (phase === 'look' || phase === 'leaving') return round.isMixed ? t(THEN[task]) : null;
    if (task === 'backwards') return t(S.backwards);
    if (task === 'neighbours' && step) return t(step.place > step.clue ? S.behind : S.before);
    return round.isMixed ? t(THEN[task]) : null;
  };

  /** Letters of the longest sentence that the sign shows in this round. Arabic vowel marks take no room. */
  const longestSign = Math.max(...[THEN[task], ...(task === 'backwards' ? [S.backwards] : []), ...steps.map(({ place, clue }) => (place > clue ? S.behind : S.before))].map((text) => t(text).replace(/\p{M}/gu, '').length));

  return {
    phase: reveal ? ('build' as const) : phase,
    order, filled, waiting, isWhole, isDriving, isBuilding, step, sign: signText(), longestSign, standsAt, signal, drop, touch, greet,
    /** Screen readers hear what is asked, those who look see the glow. */
    accepts: (place: number) => (task === 'neighbours' ? place === waiting : open.includes(place)),
    placeFor: () => (waiting === undefined ? null : placeId(waiting)),
  };
}
