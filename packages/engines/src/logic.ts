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
};

/** Engine versions, for checking whether downloaded content can run here. */
export const ENGINE_VERSIONS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.values(ENGINES).map((engine) => [engine.id, engine.version]),
);
