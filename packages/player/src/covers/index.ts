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
import { cover as dots } from './dots.tsx';
import { cover as where } from './where.tsx';
import { cover as order } from './order.tsx';
import { cover as treasure } from './treasure.tsx';
import { cover as circuit } from './circuit.tsx';
import { cover as pilot } from './pilot.tsx';
import { cover as discover } from './discover.tsx';
import { cover as quiz } from './quiz.tsx';
import { cover as sums } from './sums.tsx';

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

/** Undefined for engines that this version of the app does not know. */
export const coverOf = (engineId: string): EngineCover | undefined => (Object.hasOwn(COVERS, engineId) ? COVERS[engineId as EngineId] : undefined);
