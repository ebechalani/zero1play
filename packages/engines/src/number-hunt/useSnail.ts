import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { createRng, type Rng } from '@zero1/core';
import { neighboursOf, spotOf } from './ground.ts';
import type { GardenRound } from './plan.ts';

/** Milliseconds: a nap with the way to it, and the way alone. */
const NAP = 7200;
export const STROLL = 2400;
const HURRY = 700;

interface SnailOptions {
  round: GardenRound;
  runs: boolean;
  speed: number;
  /** Stones that somebody needs now. The snail makes room at once. */
  busy: readonly number[];
}

/** Strolls from stone to stone, and sleeps on each of them for a while. */
export function useSnail({ round, runs, speed, busy }: SnailOptions) {
  const rng = useRef<Rng>(null!);
  rng.current ??= createRng(round.seed);
  const [snail, setSnail] = useState(() => {
    const free = round.stones.map((_, stone) => stone).filter((stone) => !neighboursOf(round, round.start).includes(stone) && stone !== round.start);
    return { at: rng.current.pick(free), from: 0, isQuick: false };
  });
  const { at } = snail;
  const isInTheWay = busy.includes(at);

  const move = useEffectEvent(() => {
    const ways = neighboursOf(round, at).filter((stone) => !busy.includes(stone));
    // Straight on is nicer than back and forth.
    const onwards = ways.filter((stone) => stone !== snail.from);
    if (ways.length > 0) setSnail({ at: rng.current.pick(onwards.length > 0 ? onwards : ways), from: at, isQuick: isInTheWay });
  });
  useEffect(() => {
    if (!runs) return;
    const timer = setTimeout(move, isInTheWay ? 0 : NAP / speed);
    return () => clearTimeout(timer);
  }, [at, runs, isInTheWay, speed]);

  return { at, from: snail.from, time: (snail.isQuick ? HURRY : STROLL) / speed };
}

/** Which way it looks: to where it came from it turns its back. */
export const looksRight = (round: GardenRound, isTurned: boolean, from: number, at: number) => spotOf(round, isTurned, at).x > spotOf(round, isTurned, from).x;
