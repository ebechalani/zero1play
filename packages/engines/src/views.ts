import type { EngineId } from '@zero1/core';
import type { EngineView } from '@zero1/engine-sdk';

/** The visible half of every engine, loaded when it is first played. */
const LOADERS: Readonly<Record<EngineId, () => Promise<{ view: EngineView }>>> = {
  'drag-drop': () => import('./drag-drop/view.ts'),
  memory: () => import('./memory/view.ts'),
  counting: () => import('./counting/view.ts'),
  'match-words': () => import('./match-words/view.ts'),
  sorting: () => import('./sorting/view.ts'),
  pattern: () => import('./pattern/view.ts'),
  'listen-select': () => import('./listen-select/view.ts'),
  'robot-grid': () => import('./robot-grid/view.ts'),
  'line-up': () => import('./line-up/view.ts'),
  typing: () => import('./typing/view.ts'),
  music: () => import('./music/view.ts'),
  pointer: () => import('./pointer/view.ts'),
  trace: () => import('./trace/view.ts'),
  maze: () => import('./maze/view.ts'),
  dots: () => import('./dots/view.ts'),
  jigsaw: () => import('./jigsaw/view.ts'),
  tangram: () => import('./tangram/view.ts'),
  differences: () => import('./differences/view.ts'),
  paint: () => import('./paint/view.ts'),
  'grid-paint': () => import('./grid-paint/view.ts'),
  crane: () => import('./crane/view.ts'),
  where: () => import('./where/view.ts'),
};

const loaded = new Map<string, Promise<EngineView>>();

export function hasEngine(id: string): id is EngineId {
  return id in LOADERS;
}

export function loadEngineView(id: string): Promise<EngineView> {
  if (!hasEngine(id)) return Promise.reject(new Error(`This version of the app has no engine called "${id}".`));
  let view = loaded.get(id);
  if (!view) {
    view = LOADERS[id]().then((module) => module.view);
    // A failed download must not be remembered, so the next try can succeed.
    view.catch(() => loaded.delete(id));
    loaded.set(id, view);
  }
  return view;
}
