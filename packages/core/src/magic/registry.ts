import type { EngineLogic } from '../engine.ts';

/** Every engine an app can run, by id. The apps pass it in, because core contains no engine itself. */
export type EngineRegistry = Readonly<Record<string, EngineLogic>>;

/** The id may come from a file somebody else made, so words that every object knows, like `constructor`, must not match. */
export function findEngine(engines: EngineRegistry, id: string): EngineLogic | undefined {
  return Object.hasOwn(engines, id) ? engines[id] : undefined;
}
