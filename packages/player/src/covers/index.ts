// What every kind of game shows on its covers. A new engine adds a file here and a line below.
import type { EngineId } from '@zero1/core';
import { cover as counting } from './counting.tsx';
import { cover as dragDrop } from './drag-drop.tsx';
import { cover as listenSelect } from './listen-select.tsx';
import { cover as matchWords } from './match-words.tsx';
import { cover as memory } from './memory.tsx';
import type { EngineCover } from './parts.tsx';
import { cover as pattern } from './pattern.tsx';
import { cover as robotGrid } from './robot-grid.tsx';
import { cover as sorting } from './sorting.tsx';
import { cover as lineUp } from './line-up.tsx';
import { cover as typing } from './typing.tsx';
import { cover as music } from './music.tsx';
import { cover as pointer } from './pointer.tsx';
import { cover as trace } from './trace.tsx';
import { cover as maze } from './maze.tsx';
import { cover as dots } from './dots.tsx';
import { cover as jigsaw } from './jigsaw.tsx';
import { cover as tangram } from './tangram.tsx';
import { cover as differences } from './differences.tsx';
import { cover as paint } from './paint.tsx';
import { cover as gridPaint } from './grid-paint.tsx';
import { cover as crane } from './crane.tsx';
import { cover as where } from './where.tsx';
import { cover as football } from './football.tsx';
import { cover as balance } from './balance.tsx';
import { cover as codes } from './codes.tsx';
import { cover as order } from './order.tsx';
import { cover as flight } from './flight.tsx';
import { cover as treasure } from './treasure.tsx';
import { cover as circuit } from './circuit.tsx';
import { cover as pilot } from './pilot.tsx';
import { cover as mix } from './mix.tsx';
import { cover as lab } from './lab.tsx';
import { cover as clock } from './clock.tsx';
import { cover as shop } from './shop.tsx';
import { cover as fractions } from './fractions.tsx';
import { cover as sudoku } from './sudoku.tsx';
import { cover as traffic } from './traffic.tsx';
import { cover as tower } from './tower.tsx';
import { cover as scales } from './scales.tsx';
import { cover as share } from './share.tsx';
import { cover as compare } from './compare.tsx';
import { cover as numberLine } from './number-line.tsx';
import { cover as lights } from './lights.tsx';
import { cover as mapColors } from './map-colors.tsx';
import { cover as train } from './train.tsx';
import { cover as oddOneOut } from './odd-one-out.tsx';
import { cover as map } from './map.tsx';
import { cover as discover } from './discover.tsx';
import { cover as calendar } from './calendar.tsx';
import { cover as family } from './family.tsx';
import { cover as secretCode } from './secret-code.tsx';
import { cover as quiz } from './quiz.tsx';
import { cover as numberHunt } from './number-hunt.tsx';
import { cover as reach } from './reach.tsx';
import { cover as chess } from './chess.tsx';
import { cover as draughts } from './draughts.tsx';
import { cover as mill } from './mill.tsx';
import { cover as mancala } from './mancala.tsx';
import { cover as lastMarble } from './last-marble.tsx';
import { cover as letters } from './letters.tsx';
import { cover as sums } from './sums.tsx';
import { cover as columns } from './columns.tsx';

export const COVERS: Readonly<Record<EngineId, EngineCover>> = {
  'drag-drop': dragDrop,
  memory,
  counting,
  'match-words': matchWords,
  sorting,
  pattern,
  'listen-select': listenSelect,
  'robot-grid': robotGrid,
  'line-up': lineUp,
  typing,
  music,
  pointer,
  trace,
  maze,
  dots,
  jigsaw,
  tangram,
  differences,
  paint,
  'grid-paint': gridPaint,
  crane,
  where,
  football,
  balance,
  codes,
  order,
  flight,
  treasure,
  circuit,
  pilot,
  mix,
  lab,
  clock,
  shop,
  fractions,
  sudoku,
  traffic,
  tower,
  scales,
  share,
  compare,
  'number-line': numberLine,
  lights,
  'map-colors': mapColors,
  train,
  'odd-one-out': oddOneOut,
  map,
  discover,
  calendar,
  family,
  'secret-code': secretCode,
  quiz,
  'number-hunt': numberHunt,
  reach,
  chess,
  draughts,
  mill,
  mancala,
  'last-marble': lastMarble,
  letters,
  sums,
  columns,
};

/** Undefined for engines that this version of the app does not know. */
export const coverOf = (engineId: string): EngineCover | undefined => (Object.hasOwn(COVERS, engineId) ? COVERS[engineId as EngineId] : undefined);
