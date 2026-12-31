// A move as it is seen: the hand takes the seeds, lets one fall into every pit, and then comes the harvest.
import { useEffect, useEffectEvent, useState } from 'react';
import type { StageEnv } from '@zero1/engine-sdk';
import { sow, type Board, type Game } from './rules.ts';

/** Every seed has a number of its own. First the pits, then what side 0 and what side 1 has harvested. */
export type Piles = readonly (readonly number[])[];

export interface Frame {
  kind: 'lift' | 'sow' | 'take' | 'spare' | 'gather';
  /** The pit it is about. */
  pit: number;
  piles: Piles;
  /** The seeds in the hand. */
  hand: readonly number[];
  /** Those that move now. */
  moving: readonly number[];
  /** Milliseconds until the next one. */
  time: number;
}

export function pilesOf({ pits, stores }: Board): Piles {
  let next = 0;
  return [...pits, ...stores].map((count) => Array.from({ length: count }, () => next++));
}

const LIFT = 380;
const TAKE = 520;
/** Long enough to say what happens. */
const GATHER = 2400;
/** A single seed. Many of them go faster, or somebody would have to wait. */
const paceOf = (count: number, aloud: boolean) => (aloud ? Math.min(680, 7000 / count) : Math.min(300, 3600 / count));

/** All pictures of a move, one after the other. Every one of them holds every seed exactly once. */
export function framesOf(piles: Piles, board: Board, pit: number, game: Game, aloud: boolean): Frame[] {
  const { path, taken, isSpared, isGathered } = sow(board, pit, game);
  const now = piles.map((pile) => [...pile]);
  const hand = now[pit]!;
  now[pit] = [];
  const frames: Frame[] = [];
  const show = (kind: Frame['kind'], place: number, moving: readonly number[], time: number) => void frames.push({ kind, pit: place, piles: now.map((pile) => [...pile]), hand: [...hand], moving, time });
  const store = now[2 * game.cols + board.turn]!;

  show('lift', pit, [...hand], LIFT);
  const pace = paceOf(path.length, aloud);
  for (const place of path) {
    const seed = hand.shift()!;
    now[place]!.push(seed);
    show('sow', place, [seed], pace);
  }
  for (const place of taken) {
    const seeds = now[place]!;
    store.push(...seeds);
    now[place] = [];
    show('take', place, seeds, TAKE);
  }
  if (isSpared) show('spare', path.at(-1)!, now[path.at(-1)!]!, TAKE);
  if (isGathered) {
    const moving: number[] = [];
    for (let place = 0; place < 2 * game.cols; place++) {
      now[2 * game.cols + (place < game.cols ? 0 : 1)]!.push(...now[place]!);
      moving.push(...now[place]!);
      now[place] = [];
    }
    if (moving.length > 0) show('gather', pit, moving, GATHER);
  }
  return frames;
}
export const timeOf = (frames: readonly Frame[]) => frames.reduce((all, { time }) => all + time, 0);

interface Shown {
  /** The match as far as it was looked at. */
  board: Board;
  /** The seeds after every move, so that they find their way home when one is taken back. */
  past: Piles[];
  frames: Frame[];
  at: number;
}
interface Options {
  match: { state: Board; count: number; last: number | null };
  game: Game;
  aloud: boolean;
  env: StageEnv;
  /** Something starts to move. */
  onFrame(frame: Frame, index: number, frames: readonly Frame[]): void;
}

/** Follows the match, one picture after the other. It stands still while the game is paused. */
export function useSowing({ match: { state, count, last }, game, aloud, env, onFrame }: Options) {
  const [shown, setShown] = useState<Shown>(() => ({ board: state, past: [pilesOf(state)], frames: [], at: 0 }));
  if (shown.board !== state) {
    const isMove = count === shown.past.length && last !== null;
    const before = shown.past.at(-1)!;
    const frames = isMove ? framesOf(before, shown.board, last, game, aloud) : [];
    const past = isMove ? [...shown.past, frames.at(-1)!.piles] : shown.past.slice(0, count + 1);
    setShown({ board: state, past, frames, at: env.reducedMotion ? frames.length : 0 });
  }
  const { frames, at, past } = shown;
  const frame = frames[at] ?? null;
  const next = useEffectEvent(() => {
    setShown({ ...shown, at: at + 1 });
    if (frames[at + 1]) onFrame(frames[at + 1]!, at + 1, frames);
  });
  useEffect(() => {
    if (!frame || env.paused) return;
    const timer = setTimeout(next, frame.time / env.speed);
    return () => clearTimeout(timer);
  }, [frame, env.paused, env.speed]);
  return { frame, at, frames, piles: frame?.piles ?? past.at(-1)! };
}
