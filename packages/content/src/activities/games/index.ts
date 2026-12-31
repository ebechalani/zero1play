// The ready-made games of the kinds that have a file of their own. Each one names its world.
import type { ActivitySeed } from '../seed.ts';
import lineUp from './line-up.ts';
import typing from './typing.ts';
import music from './music.ts';
import pointer from './pointer.ts';
import trace from './trace.ts';
import maze from './maze.ts';
import dots from './dots.ts';
import jigsaw from './jigsaw.ts';
import tangram from './tangram.ts';
import differences from './differences.ts';
import paint from './paint.ts';
import where from './where.ts';
import football from './football.ts';
import order from './order.ts';
import treasure from './treasure.ts';
import circuit from './circuit.ts';
import pilot from './pilot.ts';
import shop from './shop.ts';
import fractions from './fractions.ts';
import numberLine from './number-line.ts';
import discover from './discover.ts';
import quiz from './quiz.ts';
import numberHunt from './number-hunt.ts';
import sums from './sums.ts';
import memory from './memory.ts';

export const GAMES: ActivitySeed[] = [
  ...lineUp,
  ...typing,
  ...music,
  ...pointer,
  ...trace,
  ...maze,
  ...dots,
  ...jigsaw,
  ...tangram,
  ...differences,
  ...paint,
  ...where,
  ...football,
  ...order,
  ...treasure,
  ...circuit,
  ...pilot,
  ...shop,
  ...fractions,
  ...numberLine,
  ...discover,
  ...quiz,
  ...numberHunt,
  ...sums,
  ...memory,
];
