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
import mix from './mix.ts';
import lab from './lab.ts';
import clock from './clock.ts';
import shop from './shop.ts';
import fractions from './fractions.ts';
import sudoku from './sudoku.ts';
import traffic from './traffic.ts';
import tower from './tower.ts';
import scales from './scales.ts';
import share from './share.ts';
import compare from './compare.ts';
import numberLine from './number-line.ts';
import lights from './lights.ts';
import mapColors from './map-colors.ts';
import train from './train.ts';
import oddOneOut from './odd-one-out.ts';
import map from './map.ts';
import discover from './discover.ts';
import calendar from './calendar.ts';
import family from './family.ts';
import secretCode from './secret-code.ts';
import quiz from './quiz.ts';
import numberHunt from './number-hunt.ts';
import reach from './reach.ts';
import chess from './chess.ts';
import draughts from './draughts.ts';
import mill from './mill.ts';
import mancala from './mancala.ts';
import lastMarble from './last-marble.ts';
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
  ...mix,
  ...lab,
  ...clock,
  ...shop,
  ...fractions,
  ...sudoku,
  ...traffic,
  ...tower,
  ...scales,
  ...share,
  ...compare,
  ...numberLine,
  ...lights,
  ...mapColors,
  ...train,
  ...oddOneOut,
  ...map,
  ...discover,
  ...calendar,
  ...family,
  ...secretCode,
  ...quiz,
  ...numberHunt,
  ...reach,
  ...chess,
  ...draughts,
  ...mill,
  ...mancala,
  ...lastMarble,
  ...letters,
  ...sums,
  ...columns,
  ...memory,
  ...robotGrid,
];
