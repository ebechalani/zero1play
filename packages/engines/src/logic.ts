// The user-interface-free half of every engine. Safe to import on a server.
import type { EngineId, EngineLogic } from '@zero1/core';
import { counting } from './counting/logic.ts';
import { dragDrop } from './drag-drop/logic.ts';
import { listenSelect } from './listen-select/logic.ts';
import { matchWords } from './match-words/logic.ts';
import { memory } from './memory/logic.ts';
import { pattern } from './pattern/logic.ts';
import { robotGrid } from './robot-grid/logic.ts';
import { sorting } from './sorting/logic.ts';
import { lineUp } from './line-up/logic.ts';
import { typing } from './typing/logic.ts';
import { music } from './music/logic.ts';
import { pointer } from './pointer/logic.ts';
import { trace } from './trace/logic.ts';
import { maze } from './maze/logic.ts';
import { dots } from './dots/logic.ts';
import { jigsaw } from './jigsaw/logic.ts';
import { tangram } from './tangram/logic.ts';
import { differences } from './differences/logic.ts';
import { paint } from './paint/logic.ts';
import { gridPaint } from './grid-paint/logic.ts';
import { crane } from './crane/logic.ts';
import { where } from './where/logic.ts';
import { football } from './football/logic.ts';
import { balance } from './balance/logic.ts';
import { codes } from './codes/logic.ts';
import { order } from './order/logic.ts';
import { flight } from './flight/logic.ts';
import { treasure } from './treasure/logic.ts';
import { circuit } from './circuit/logic.ts';
import { pilot } from './pilot/logic.ts';
import { mix } from './mix/logic.ts';
import { lab } from './lab/logic.ts';
import { clock } from './clock/logic.ts';
import { shop } from './shop/logic.ts';
import { fractions } from './fractions/logic.ts';
import { sudoku } from './sudoku/logic.ts';
import { traffic } from './traffic/logic.ts';
import { tower } from './tower/logic.ts';
import { scales } from './scales/logic.ts';
import { share } from './share/logic.ts';
import { compare } from './compare/logic.ts';
import { numberLine } from './number-line/logic.ts';
import { lights } from './lights/logic.ts';
import { mapColors } from './map-colors/logic.ts';
import { train } from './train/logic.ts';
import { oddOneOut } from './odd-one-out/logic.ts';
import { map } from './map/logic.ts';
import { discover } from './discover/logic.ts';
import { calendar } from './calendar/logic.ts';
import { family } from './family/logic.ts';
import { secretCode } from './secret-code/logic.ts';
import { quiz } from './quiz/logic.ts';
import { numberHunt } from './number-hunt/logic.ts';
import { reach } from './reach/logic.ts';
import { chess } from './chess/logic.ts';
import { draughts } from './draughts/logic.ts';
import { mill } from './mill/logic.ts';
import { mancala } from './mancala/logic.ts';
import { lastMarble } from './last-marble/logic.ts';
import { letters } from './letters/logic.ts';
import { sums } from './sums/logic.ts';
import { columns } from './columns/logic.ts';

/** Every engine this version of the app can run. Adding an engine means adding a line here and in `views.ts`. */
export const ENGINES: Readonly<Record<EngineId, EngineLogic>> = {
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

/** Engine versions, for checking whether downloaded content can run here. */
export const ENGINE_VERSIONS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.values(ENGINES).map((engine) => [engine.id, engine.version]),
);
