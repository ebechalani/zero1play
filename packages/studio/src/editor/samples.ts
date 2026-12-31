import { createActivity, nowIso, type Activity, type EngineRegistry, type Library, type Template } from '@zero1/core';

/** A place and a few pictures that show a template at its best, before anybody has chosen others. */
const SAMPLES: Record<string, string[]> = {
  'memory-pictures': ['bg-farm', 'cow', 'duck', 'sheep', 'horse'],
  'match-shadows': ['bg-forest', 'butterfly', 'frog', 'mushroom', 'tree'],
  'listen-pick': ['bg-kingdom', 'cat', 'dog', 'rabbit', 'bee'],
  'count-objects': ['bg-studio', 'apple', 'orange', 'pear'],
  'picture-to-word': ['bg-classroom', 'sun', 'moon', 'book', 'ball'],
  'word-to-picture': ['bg-beach', 'fish', 'crab', 'ball', 'sun'],
  'continue-pattern': ['bg-lab', 'shape-star', 'shape-heart', 'shape-circle', 'shape-square'],
  'count-tap': ['bg-beach', 'fish', 'crab', 'turtle'],
  'memory-shadows': ['bg-jungle', 'lion', 'elephant', 'monkey', 'parrot'],
  'match-words-drag': ['bg-city', 'car', 'bus', 'bicycle', 'train'],
  'connect-words': ['bg-studio', 'pencil', 'scissors', 'paintbrush', 'book'],
  'memory-words': ['bg-classroom', 'banana', 'apple', 'lemon', 'grapes'],
  'missing-in-pattern': ['bg-kingdom', 'shape-triangle', 'shape-circle', 'shape-square'],
  'sort-baskets': ['bg-farm', 'tomato', 'banana', 'strawberry', 'lemon', 'apple', 'corn'],
  'two-groups': ['bg-valley', 'cow', 'lion', 'sheep', 'tiger', 'hen', 'elephant'],
  'match-related': ['bg-farm', 'cow', 'milk', 'hen', 'egg', 'bee', 'honey'],
  'first-additions': ['bg-valley', 'duck', 'frog', 'butterfly'],
  'first-subtractions': ['bg-forest', 'owl', 'leaf', 'frog'],
  'sounds-pick': ['bg-farm', 'cow', 'duck', 'cat', 'dog'],
  'robot-first-steps': ['bg-factory'],
  'robot-maze': ['bg-space'],
  'robot-loops': ['bg-cyber'],
  'robot-debug': ['bg-lab'],
};

/** An activity that only exists to be looked at, as the cover of a template. */
export function sampleOf(template: Template, library: Pick<Library, 'resource' | 'resources' | 'catalog' | 'activities'>, engines: EngineRegistry): Activity | null {
  const engine = engines[template.engineId];
  if (!engine) return null;
  // Whoever made our own game of this kind has chosen the pictures that fit best.
  const ours = SAMPLES[template.id] ? undefined : library.activities().find(({ templateId, status }) => templateId === template.id && status === 'published');
  if (ours) return ours;
  const wanted = (SAMPLES[template.id] ?? []).flatMap((id) => library.resource(id) ?? []);
  const resources = wanted.length > 0 ? wanted : library.resources().slice(0, 6);
  return createActivity({ engine, template, resources, catalog: library.catalog, lang: 'en', now: nowIso(), id: `sample-${template.id}` });
}
