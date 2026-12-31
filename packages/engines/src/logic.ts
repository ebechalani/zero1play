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
import { dots } from './dots/logic.ts';
import { where } from './where/logic.ts';
import { order } from './order/logic.ts';
import { treasure } from './treasure/logic.ts';
import { circuit } from './circuit/logic.ts';
import { pilot } from './pilot/logic.ts';
import { discover } from './discover/logic.ts';
import { quiz } from './quiz/logic.ts';
import { sums } from './sums/logic.ts';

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
  dots,
  where,
  order,
  treasure,
  circuit,
  pilot,
  discover,
  quiz,
  sums,
};

/** Engine versions, for checking whether downloaded content can run here. */
export const ENGINE_VERSIONS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.values(ENGINES).map((engine) => [engine.id, engine.version]),
);
