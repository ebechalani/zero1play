// Plays one small world: takes the touches, tells what happened, counts, helps, shows the solution and ends the round.
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { heard, useEnding, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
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
}

/** After so much time without a touch the hand shows the way. Milliseconds. */
const PATIENCE = 2600;
/** The player waits seven seconds with the solution. The whole way has to be seen until then. */
const SHOWN_IN = 5200;
const LONGEST_SHOW = 900;
/** Calm mode only fades, and that is quick. */
const CALM = 450;

export function useLab<State>({ env, api, machine, guided, words, task, lasts, ride, rideStep = 950 }: LabOptions<State>): Lab<State> {
  const { t } = useLocale();
  const guide = useMemo(() => guideOf(machine), [machine]);
  const [state, setState] = useState(machine.start);
  const [happening, setHappening] = useState<Happening | null>(null);
  const [isBusy, setBusy] = useState(false);
  const [isIdle, setIdle] = useState(true);
  const [isOver, setOver] = useState(false);
  const [isRiding, setRiding] = useState(false);
  const [isHeard, setHeard] = useState(false);
  /** Ahead of the screen, for fast fingers. */
  const now = useRef({ state: machine.start, doing: null as string | null, waiting: null as string | null, best: Infinity, n: 0 });

  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const later = useCallback((run: () => void, ms: number) => {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      run();
    }, ms);
    timers.current.add(timer);
  }, []);
  const stop = useCallback(() => {
    for (const timer of timers.current) clearTimeout(timer);
    timers.current.clear();
  }, []);
  useEffect(() => stop, [stop]);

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
      const next = world.waiting;
      world.doing = world.waiting = null;
      setBusy(false);
      if (next) act(next);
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
    const [frames, step] = [ride(now.current.state), rideStep / env.speed];
    frames.forEach((state, i) => later(() => setState(state), i * step + 200));
    later(() => setHeard(true), frames.length * step + 900);
  };

  const act = useEffectEvent((action: string) => {
    const world = now.current;
    if (env.paused || env.reveal || isOver) return;
    if (world.doing === null) perform(action);
    // One touch is remembered while something moves, but not a nervous double tap.
    else if (world.doing !== action) world.waiting = action;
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
    const timer = setTimeout(() => setIdle(true), PATIENCE / env.speed);
    return () => clearTimeout(timer);
  }, [isIdle, isBusy, isOver, state, env.speed]);

  // The solution runs by itself, from wherever the child is.
  const [showStep, setShowStep] = useState(0);
  const show = useEffectEvent(() => {
    stop();
    now.current.doing = now.current.waiting = null;
    setBusy(true);
    const way = guide.way(now.current.state);
    const ms = Math.min(LONGEST_SHOW, SHOWN_IN / Math.max(1, way.length));
    setShowStep(ms);
    way.forEach((action, i) => later(() => happen(action), 300 + i * ms));
  });
  useEffect(() => {
    if (!env.reveal) return;
    show();
    return stop;
  }, [env.reveal, stop]);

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
    finger: next !== null && (env.hint > 1 || (guided && isIdle)) ? next : null,
    pace: (env.reveal ? showStep / 1700 : isRiding ? rideStep / 1500 : 1) / env.speed,
    isOver: isOver || (env.reveal && machine.isDone(state)),
    skip() {
      if (!isRiding || env.paused) return;
      stop();
      setHeard(true);
    },
  };
}
