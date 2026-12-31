// The ready-made games of the kinds that have a file of their own. Each one names its world.
import type { ActivitySeed } from '../seed.ts';
import lineUp from './line-up.ts';
import typing from './typing.ts';
import music from './music.ts';
import pointer from './pointer.ts';
import trace from './trace.ts';
import dots from './dots.ts';
import where from './where.ts';
import order from './order.ts';
import treasure from './treasure.ts';
import circuit from './circuit.ts';
import pilot from './pilot.ts';
import discover from './discover.ts';
import quiz from './quiz.ts';
import sums from './sums.ts';
import memory from './memory.ts';

export const GAMES: ActivitySeed[] = [
  ...lineUp,
  ...typing,
  ...music,
  ...pointer,
  ...trace,
  ...dots,
  ...where,
  ...order,
  ...treasure,
  ...circuit,
  ...pilot,
  ...discover,
  ...quiz,
  ...sums,
  ...memory,
];
