// What every flight has in common: its clock, its bumps, its help, and how it ends.
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useEnding, useGameLoop, useLater, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { DT, type Control, type Flight } from './flight.ts';
import type { PilotRound } from './logic.ts';
import { factOf, S } from './strings.ts';

/** Seconds for which the arrows of one hint stay. */
const TIP = 9;
/** Seconds between two looks at what is best now. An arrow that changes faster cannot be read. */
const LOOK = 0.25;
/** So many seconds somebody may be stuck before the help comes by itself, and then it rests for a while. */
const PATIENCE = 4;
const REST = 15;
/** Somebody who bumps this often, and again after every three more, does not know what to do. The help comes when everybody has laughed. */
const needsHelp = (bumps: number) => bumps % 3 === 2;
const AFTER_BUMP = 1.5;
/** Milliseconds between the sound of the landing and the true sentence. */
const LANDED = 700;
/** So long somebody needs to read the sentence, also when no voice is heard, and so long they wait for a voice at most. */
const readingTime = (sentence: string) => 1000 + 45 * sentence.replace(/\p{M}/gu, '').length;
const PATIENT = 14_000;

export interface Advice {
  /** The button that glows. Null: let go. */
  press: Control | null;
  words: Phrase;
}

interface FlightOptions<F extends Flight> {
  env: StageEnv;
  api: StageApi;
  round: PilotRound;
  root: RefObject<HTMLElement | null>;
  start(): F;
  step(flight: F): F;
  /** Writes the places of everything that moves. */
  draw(flight: F): void;
  /** What a good pilot would do now. */
  advise(flight: F): Advice;
  /** Something that only this world knows happened between two steps. */
  onStep?(before: F, after: F): void;
  /** False when the arrival was a bit rough. */
  isGentle?(flight: F): boolean;
  /** Nothing goes on like this, for example with a finger that never lets go. */
  isStuck?(flight: F): boolean;
  /** What is special here. It is said with the first touch, when the task itself has been told. */
  news?: Phrase | null;
  /** The picture has changed its size: everything is drawn again. */
  size: string;
}

export function useFlight<F extends Flight>({ env, api, round, root, start, step, draw, advise, onStep, isGentle, isStuck, news, size }: FlightOptions<F>) {
  const { t } = useLocale();
  const flight = useRef<F>(null as unknown as F);
  flight.current ??= start();
  const [isThere, setThere] = useState(false);
  const [isHeard, setHeard] = useState(false);
  /** Seconds that are left of the help, until the next look, of being stuck, and until the help that comes after a bump. */
  const clock = useRef({ tip: 0, look: 0, stuck: 0, soon: 0 });
  /** The questions that were not right the first time. */
  const missed = useRef(new Set<string>());
  const fact = factOf(round);

  const tell = (name: string, value: string | null) => {
    const { dataset } = root.current ?? {};
    if (!dataset) return;
    if (value === null) delete dataset[name];
    else if (dataset[name] !== value) dataset[name] = value;
  };
  const miss = (question: string) => {
    if (missed.current.has(question)) return;
    missed.current.add(question);
    // The bump was heard. A second sound would only make it worse.
    api.attempt({ question, correct: false, quiet: true });
  };

  const arrive = (now: F) => {
    setThere(true);
    // Before the mistake: where a teacher allows only so many, a rough landing must not end the round as a lost one.
    api.markSolved();
    if (isGentle && !isGentle(now)) miss('soft');
    // One good sound, however much was right the first time.
    ['arrive', 'soft', 'no-bump'].filter((id) => !missed.current.has(id)).forEach((question, i) => api.attempt({ question, correct: true, quiet: i > 0 }));
    api.mascot('celebrating', 2600);
    api.announce(t(S.arrived));
  };

  /** The sound of the landing, then the sentence to its end. Whoever opens the menu in the middle of it hears it once more. */
  const { later } = useLater(env.held);
  const tellFact = useEffectEvent((onHeard: () => void) => {
    const reading = new Promise<void>((done) => later(done, readingTime(t(fact)) / env.speed));
    later(onHeard, PATIENT);
    void Promise.all([api.say(fact), reading]).then(onHeard);
  });
  useEffect(() => {
    if (!isThere || isHeard || env.held) return;
    let isGone = false;
    const forget = later(() => tellFact(() => !isGone && setHeard(true)), LANDED / env.speed);
    return () => {
      isGone = true;
      forget();
    };
  }, [isThere, isHeard, env.held, env.speed, later]);

  const help = () => {
    clock.current.tip = TIP;
    clock.current.look = 0;
    const { press, words } = advise(flight.current);
    tell('advice', press ?? 'rest');
    void api.say(words);
  };

  useGameLoop({
    runs: !env.paused && !env.reveal,
    // In calm mode everything takes twice as long.
    speed: env.speed * (env.reducedMotion ? 0.5 : 1),
    step() {
      const before = flight.current;
      const now = step(before);
      flight.current = now;
      const time = clock.current;
      if (before.phase === 'waiting' && now.phase === 'flying' && news) void api.say(news);
      if (now.bumps > before.bumps) {
        api.sfx('bump');
        api.mascot('surprised', 1200);
        api.announce(t(now.laugh > 0 ? S.bump : S.missed));
        // The first one costs one of three questions and the next one a second. Arriving always counts.
        miss(now.bumps === 1 ? 'no-bump' : 'soft');
        if (needsHelp(now.bumps)) time.soon = AFTER_BUMP;
      }
      onStep?.(before, now);
      if (now.phase === 'arrived' && before.phase !== 'arrived') arrive(now);
      if (now.phase !== 'waiting') time.tip = Math.max(0, time.tip - DT);
      if (now.phase === 'flying') time.stuck = isStuck?.(now) ? time.stuck + DT : Math.min(0, time.stuck + DT);
      if (time.stuck > PATIENCE) {
        time.stuck = -REST;
        help();
      }
      if (time.soon > 0 && now.phase === 'flying') {
        time.soon -= DT;
        // Whoever has the arrows already needs no second voice.
        if (time.soon <= 0 && time.tip === 0) help();
      }
      time.look -= DT;
      if (time.look <= 0) {
        time.look = LOOK;
        const isHelping = time.tip > 0 && now.phase !== 'arrived';
        tell('advice', isHelping ? (advise(now).press ?? 'rest') : null);
      }
    },
    draw() {
      const now = flight.current;
      tell('phase', now.phase);
      tell('laugh', now.laugh > 0 ? '1' : null);
      draw(now);
    },
  });

  // The first picture, and a new one after the window was turned.
  const show = useEffectEvent(() => {
    if (flight.current.phase === 'waiting') flight.current = start();
    tell('phase', flight.current.phase);
    draw(flight.current);
  });
  useLayoutEffect(() => show(), [size]);

  const helpNow = useEffectEvent(help);
  useEffect(() => {
    if (env.hint > 0) helpNow();
  }, [env.hint]);

  useEnding(isThere, isHeard, env, api);
  return { flight, isThere, fact };
}
