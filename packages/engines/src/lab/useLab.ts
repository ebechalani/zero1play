// Plays one small world: takes the touches, tells what happened, counts, helps, shows the solution and ends the round.
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { heard, useEnding, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { useLater } from '../tower/useLater.ts';
import { guideOf, type Answer, type Machine } from './machine.ts';
import { playStep } from './sounds.ts';
import type { Words } from './strings.ts';

/** The last thing that happened. `n` is a new number each time, so that the same thing can happen again. */
export interface Happening {
  action: string;
  answer: Answer;
  news: string;
  n: number;
}

export interface Lab<State> {
  state: State;
  happening: Happening | null;
  /** The sentence below the scene. */
  words: Phrase;
  touch(action: string): void;
  /** What glows. */
  glow: string[];
  /** Where the pointing hand is. */
  finger: string | null;
  /** How fast everything moves: 1 is normal, 0.5 twice as fast. */
  pace: number;
  /** The goal is reached. */
  isOver: boolean;
  /** Ends the last ride early. */
  skip(): void;
  /** A menu is open: everything stands still. */
  isFrozen: boolean;
  /** A timer that stands still as well. Returns what calls it off. */
  later(run: () => void, ms: number): () => void;
}

export interface LabOptions<State> {
  env: StageEnv;
  api: StageApi;
  machine: Machine<State>;
  /** The next thing glows from the beginning. */
  guided: boolean;
  words: Words;
  task: string;
  /** Milliseconds that a step takes to be seen. */
  lasts(news: string): number;
  /** The whole world once more, all by itself, when the goal is reached. Nothing between the rounds. */
  ride?(end: State): State[];
  /** Milliseconds for each picture of it. */
  rideStep?: number;
  /** Two touches in a row are two steps, not a nervous double tap. */
  again?: readonly string[];
}

/** After so much time without a touch the hand shows the way. Milliseconds. */
const PATIENCE = 2600;
/** The player waits seven seconds with the solution. The whole way has to be seen until then. */
const SHOWN_IN = 5200;
const LONGEST_SHOW = 900;
/** The last ride is a treat and no lesson, also when it goes slowly. */
const LONGEST_RIDE = 14_000;
/** So many touches are remembered while something moves. */
const AHEAD = 4;
/** Calm mode only fades, and that is quick. */
const CALM = 450;

export function useLab<State>({ env, api, machine, guided, words, task, lasts, ride, rideStep = 950, again = [] }: LabOptions<State>): Lab<State> {
  const { t } = useLocale();
  const guide = useMemo(() => guideOf(machine), [machine]);
  const [state, setState] = useState(machine.start);
  const [happening, setHappening] = useState<Happening | null>(null);
  const [isBusy, setBusy] = useState(false);
  const [isIdle, setIdle] = useState(true);
  const [isOver, setOver] = useState(false);
  const [isRiding, setRiding] = useState(false);
  const [isHeard, setHeard] = useState(false);
  const [ridePace, setRidePace] = useState(1);
  /** Ahead of the screen, for fast fingers. */
  const now = useRef({ state: machine.start, doing: null as string | null, waiting: [] as string[], best: Infinity, n: 0 });

  // When the round is over, the player pauses as well, but the world may go on being glad.
  const isFrozen = env.paused && !env.reveal && !isHeard;
  const { later, forgetAll } = useLater(isFrozen);
  /** For what only the pictures need. The solution does not call that off. */
  const picture = useLater(isFrozen);

  /** Lets something happen in the world, whoever wanted it. */
  const happen = (action: string) => {
    const world = now.current;
    const step = machine.act(world.state, action);
    world.state = step.state;
    world.n += 1;
    setState(step.state);
    setHappening({ action, answer: step.answer, news: step.news, n: world.n });
    return step;
  };

  const perform = (action: string) => {
    const world = now.current;
    world.best = Math.min(world.best, guide.distance(world.state));
    const question = `step-${world.best}`;
    const { state, answer, news } = happen(action);
    playStep(news, answer, api, later);
    const left = guide.distance(state);
    // Ways round are no mistakes. Only what cannot work is, and only what leads on is right.
    if (answer === 'no') api.attempt({ question, correct: false, quiet: true });
    else if (left < world.best) api.attempt({ question, correct: true, quiet: true });
    world.best = Math.min(world.best, left);
    api.announce(t(words.news[news]));
    const saying = api.say(words.news[news]);
    if (answer === 'no') api.mascot('thinking');

    const isDone = machine.isDone(state);
    world.doing = action;
    setBusy(answer === 'did');
    setIdle(false);
    const time = (answer === 'did' ? (env.reducedMotion ? CALM : lasts(news)) : 350) / env.speed;
    if (isDone) {
      setOver(true);
      api.mascot('happy', 2400);
      void finish(saying, time);
      return;
    }
    later(() => {
      const next = world.waiting.shift();
      world.doing = null;
      // What cannot work is worth a look, before anything else happens.
      if (answer === 'no') world.waiting = [];
      setBusy(false);
      if (next && answer !== 'no') act(next);
    }, time);
  };

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const finish = async (last: unknown, time: number) => {
    await Promise.all([heard(last, env.speed), new Promise<void>((resolve) => later(resolve, time))]);
    if (!mounted.current) return;
    setBusy(false);
    if (!ride) return setHeard(true);
    setRiding(true);
    const saying = api.say(words.fact);
    if (env.reducedMotion) {
      await heard(saying, env.speed);
      return setHeard(true);
    }
    const frames = ride(now.current.state);
    const step = Math.min(rideStep / env.speed, LONGEST_RIDE / frames.length);
    setRidePace(step / 1500);
    frames.forEach((state, i) => later(() => setState(state), i * step + 200));
    later(() => setHeard(true), frames.length * step + 900);
  };

  const act = useEffectEvent((action: string) => {
    const world = now.current;
    if (env.paused || env.reveal || isOver) return;
    if (world.doing === null) perform(action);
    // Quick fingers are ahead of the pictures, so their touches are remembered, but not a nervous double tap.
    else if (world.waiting.length < AHEAD && (again.includes(action) || (world.waiting.at(-1) ?? world.doing) !== action)) world.waiting.push(action);
  });

  // The question of this round, as soon as somebody can listen.
  const wasAsked = useRef(false);
  const ask = useEffectEvent(() => {
    if (wasAsked.current) return;
    wasAsked.current = true;
    void api.say(words.tasks[task]);
  });
  useEffect(() => {
    if (!env.paused) ask();
  }, [env.paused]);

  useEffect(() => {
    if (isIdle || isBusy || isOver) return;
    return picture.later(() => setIdle(true), PATIENCE / env.speed);
  }, [isIdle, isBusy, isOver, state, env.speed, picture]);

  // Whoever asks for help hears once more what it is about, and from then on something always shows the way.
  const remind = useEffectEvent(() => {
    if (isBusy || isOver || env.reveal) return;
    setHappening(null);
    void api.say(words.tasks[task]);
  });
  useEffect(() => {
    if (env.hint > 0) remind();
  }, [env.hint]);

  // The solution runs by itself, from wherever the child is.
  const [showStep, setShowStep] = useState(0);
  const show = useEffectEvent(() => {
    forgetAll();
    now.current.doing = null;
    now.current.waiting = [];
    setBusy(true);
    const way = guide.way(now.current.state);
    const ms = Math.min(LONGEST_SHOW / env.speed, SHOWN_IN / Math.max(1, way.length));
    setShowStep(ms);
    way.forEach((action, i) => later(() => happen(action), 300 + i * ms));
  });
  useEffect(() => {
    if (!env.reveal) return;
    show();
    return forgetAll;
  }, [env.reveal, forgetAll]);

  useEnding(isOver, isHeard, env, api);

  const next = !isBusy && !isOver && !env.reveal ? guide.next(state) : null;
  const isShown = guided || env.hint > 1;
  const glow = next === null ? [] : isShown ? [next] : env.hint === 1 ? machine.actions(state).filter((action) => machine.act(state, action).answer === 'did') : [];
  return {
    state,
    happening,
    words: isRiding ? words.fact : happening ? words.news[happening.news] : words.tasks[task],
    touch: act,
    glow,
    finger: next !== null && (env.hint > (guided ? 0 : 1) || (guided && isIdle)) ? next : null,
    pace: env.reveal ? showStep / 1700 : isRiding ? ridePace : 1 / env.speed,
    isOver: isOver || (env.reveal && machine.isDone(state)),
    skip() {
      if (!isRiding || env.paused) return;
      forgetAll();
      setHeard(true);
    },
    isFrozen,
    later: picture.later,
  };
}
