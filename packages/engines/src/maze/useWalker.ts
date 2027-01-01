import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { STEP, useGameLoop, type StageEnv } from '@zero1/engine-sdk';
import type { StagePlan } from './layout.ts';
import { ordersTo, turn, wayTo, type Maze, type Point } from './maze.ts';
import { advance, isBusy, isMoving, spotOf, startWalk, type News, type Walk } from './walk.ts';

/** The answer is walked in so many seconds at most, because the game goes on by itself after seven. */
const SHOWN_IN = 5.4;
/** Places per second: a little faster in a big maze, and when the finger is far ahead. */
const paceIn = ({ ways }: Maze, lag: number) => Math.min(12, 3.2 + ways.length / 34 + lag * 1.3);

interface WalkerOptions {
  env: StageEnv;
  maze: Maze;
  plan: StagePlan | null;
  friend: RefObject<HTMLElement | null>;
  car: RefObject<HTMLElement | null>;
  light: RefObject<HTMLElement | null>;
  /** After every step, turn and bump. */
  onNews(news: News, walk: Walk): void;
  /** The friend stands still, and nothing is left to do. */
  onRest(walk: Walk): void;
}

/** Moves the friend through the maze, smoothly and without React. */
export function useWalker({ env, maze, plan, friend, car, light, onNews, onRest }: WalkerOptions) {
  const walk = useRef<Walk>(null!);
  walk.current ??= startWalk(maze);
  /** The seconds that are left for the answer, and when that was. Null while the child plays. */
  const answer = useRef<{ left: number; since: number } | null>(null);
  /** The car turns by quarters. Its angle goes on counting, so that it never spins back the long way. */
  const angle = useRef(maze.heading * 90);
  const [isAwake, setAwake] = useState(false);

  const draw = () => {
    if (!plan) return;
    const { view, place } = plan;
    const { heading, spin, part } = walk.current;
    // Calm eyes see one place after the other, without anything in between.
    const spot = view.show(spotOf(maze, env.reducedMotion ? { ...walk.current, part: 0 } : walk.current));
    const position = `translate(${(spot.x * place).toFixed(2)}px, ${(spot.y * place).toFixed(2)}px)`;
    if (friend.current) friend.current.style.transform = position;
    if (light.current) light.current.style.transform = `translate(-50%, -50%) ${position} translate(${place / 2}px, ${place / 2}px)`;
    if (!car.current) return;
    const wanted = view.heading(heading) * 90;
    const eased = part * part * (3 - 2 * part);
    if (spin === 0) angle.current += ((((wanted - angle.current + 180) % 360) + 360) % 360) - 180;
    car.current.style.transform = `rotate(${angle.current + (env.reducedMotion ? 0 : spin * 90 * eased)}deg)`;
  };
  // Also after the stage has changed its size.
  useLayoutEffect(draw);

  const tell = useEffectEvent((news: News) => onNews(news, walk.current));
  const rest = useEffectEvent(() => onRest(walk.current));
  /** The answer is in time also on a slow computer, where the clock of the game goes slower than that of the player. */
  const paceOf = (now: Walk, lag: number) => {
    const usual = paceIn(maze, lag);
    if (!answer.current) return usual;
    const time = performance.now();
    answer.current = { left: answer.current.left - (time - answer.current.since) / 1000, since: time };
    return Math.max(usual, (now.way.length + now.orders.length + 1) / Math.max(0.05, answer.current.left) / env.speed);
  };
  const step = () => {
    const now = walk.current;
    if (!isBusy(now)) return;
    const lag = now.finger ? Math.max(0, Math.hypot(...lagOf(now)) - 1.2) : 0;
    const pace = paceOf(now, lag);
    // A long answer on a slow computer makes several steps before the next picture.
    const times = Math.max(1, Math.ceil(pace * STEP));
    for (let i = 0; i < times && isBusy(now); i++) {
      const { spin } = now;
      const news = advance(maze, now, STEP / times, pace);
      // The next turn may begin before anything is drawn.
      if (news?.type === 'turned') angle.current += spin * 90;
      if (news) tell(news);
    }
    if (isBusy(now)) return;
    rest();
    setAwake(false);
  };
  const lagOf = (now: Walk): [number, number] => {
    const { x, y } = spotOf(maze, now);
    return [now.finger!.x - x - 0.5, now.finger!.y - y - 0.5];
  };
  // The time behind a menu does not count.
  useEffect(() => {
    if (!env.held && answer.current) answer.current.since = performance.now();
  }, [env.held]);
  useGameLoop({ runs: isAwake && !env.held && (env.reveal || !env.paused), speed: env.speed, step, draw });

  /** Where the friend stands as soon as it has finished the step it is making. */
  const standing = () => {
    const { place, to, heading, spin, taken } = walk.current;
    return { place: to ?? place, heading: turn(heading, spin), taken };
  };

  return {
    walk,
    standing,
    /** Changes what the friend is going to do. */
    lead(change: (walk: Walk) => void) {
      change(walk.current);
      if (isBusy(walk.current)) setAwake(true);
    },
    pull(finger: Point | null) {
      walk.current.finger = finger;
      if (isBusy(walk.current)) setAwake(true);
    },
    isMoving: () => isMoving(walk.current),
    /** Walks to the goal by itself. */
    showWay(turns: boolean) {
      const from = standing();
      const now = walk.current;
      [now.finger, now.trail] = [null, []];
      [now.way, now.orders] = turns ? [[], ordersTo(maze, from)] : [wayTo(maze, from), []];
      answer.current = { left: SHOWN_IN, since: performance.now() };
      setAwake(true);
    },
  };
}
