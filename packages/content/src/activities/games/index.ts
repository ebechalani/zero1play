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
import gridPaint from './grid-paint.ts';
import crane from './crane.ts';
import where from './where.ts';
import football from './football.ts';
import balance from './balance.ts';
import codes from './codes.ts';
import order from './order.ts';
import flight from './flight.ts';
import treasure from './treasure.ts';
import circuit from './circuit.ts';
import pilot from './pilot.ts';
import lab from './lab.ts';
import clock from './clock.ts';
import shop from './shop.ts';
import fractions from './fractions.ts';
import sudoku from './sudoku.ts';
import tower from './tower.ts';
import scales from './scales.ts';
import compare from './compare.ts';
import numberLine from './number-line.ts';
import map from './map.ts';
import discover from './discover.ts';
import quiz from './quiz.ts';
import numberHunt from './number-hunt.ts';
import reach from './reach.ts';
import chess from './chess.ts';
import letters from './letters.ts';
import sums from './sums.ts';
import columns from './columns.ts';
import memory from './memory.ts';
import robotGrid from './robot-grid.ts';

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
  ...gridPaint,
  ...crane,
  ...where,
  ...football,
  ...balance,
  ...codes,
  ...order,
  ...flight,
  ...treasure,
  ...circuit,
  ...pilot,
  ...lab,
  ...clock,
  ...shop,
  ...fractions,
  ...sudoku,
  ...tower,
  ...scales,
  ...compare,
  ...numberLine,
  ...map,
  ...discover,
  ...quiz,
  ...numberHunt,
  ...reach,
  ...chess,
  ...letters,
  ...sums,
  ...columns,
  ...memory,
  ...robotGrid,
];
