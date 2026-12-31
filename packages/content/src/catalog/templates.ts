// What a teacher can start from. The place in this list is the order: the easiest to use come first.
// Names are short and work as the beginning of a title, because a new activity is called
// "Memory cards: Farm animals". Children read titles, so the names carry all vowel marks in
// Arabic. The descriptions are for teachers. Every kind of game has a file of its own.
import first from './templates/first.ts';
import type { TemplateDraft, TemplateSeed } from './types.ts';
import lineUp from './templates/line-up.ts';
import typing from './templates/typing.ts';
import music from './templates/music.ts';
import pointer from './templates/pointer.ts';
import trace from './templates/trace.ts';
import maze from './templates/maze.ts';
import dots from './templates/dots.ts';
import jigsaw from './templates/jigsaw.ts';
import tangram from './templates/tangram.ts';
import differences from './templates/differences.ts';
import paint from './templates/paint.ts';
import gridPaint from './templates/grid-paint.ts';
import crane from './templates/crane.ts';
import where from './templates/where.ts';
import football from './templates/football.ts';
import balance from './templates/balance.ts';
import codes from './templates/codes.ts';
import order from './templates/order.ts';
import flight from './templates/flight.ts';
import treasure from './templates/treasure.ts';
import circuit from './templates/circuit.ts';
import pilot from './templates/pilot.ts';
import mix from './templates/mix.ts';
import lab from './templates/lab.ts';
import clock from './templates/clock.ts';
import shop from './templates/shop.ts';
import fractions from './templates/fractions.ts';
import sudoku from './templates/sudoku.ts';
import traffic from './templates/traffic.ts';
import tower from './templates/tower.ts';
import scales from './templates/scales.ts';
import share from './templates/share.ts';
import compare from './templates/compare.ts';
import numberLine from './templates/number-line.ts';
import lights from './templates/lights.ts';
import mapColors from './templates/map-colors.ts';
import train from './templates/train.ts';
import oddOneOut from './templates/odd-one-out.ts';
import map from './templates/map.ts';
import discover from './templates/discover.ts';
import calendar from './templates/calendar.ts';
import family from './templates/family.ts';
import secretCode from './templates/secret-code.ts';
import quiz from './templates/quiz.ts';
import numberHunt from './templates/number-hunt.ts';
import reach from './templates/reach.ts';
import chess from './templates/chess.ts';
import draughts from './templates/draughts.ts';
import mill from './templates/mill.ts';
import mancala from './templates/mancala.ts';
import lastMarble from './templates/last-marble.ts';
import letters from './templates/letters.ts';
import sums from './templates/sums.ts';
import columns from './templates/columns.ts';
import memory from './templates/memory.ts';
import robotGrid from './templates/robot-grid.ts';

const templates: TemplateDraft[] = [
  ...first,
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

export default templates.map((template, order): TemplateSeed => ({ ...template, order }));
