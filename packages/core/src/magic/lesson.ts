import type { Idea } from '../engine.ts';
import type { Lang, LocalizedText } from '../lang.ts';
import { zSequence, type Activity, type Catalog, type EngineId, type Resource, type Sequence } from '../schema/index.ts';
import { activityFrom, sharedAges } from './activity.ts';
import { findEngine, type EngineRegistry } from './registry.ts';
import { LESSON, MY_LESSON } from './texts.ts';
import { subjectOf, titleWith } from './titles.ts';

/** From recognising to producing: a word is heard and found before it is written. */
export const LEARNING_STAGES = ['discover', 'match', 'sort', 'count', 'write'] as const;
export type LearningStage = (typeof LEARNING_STAGES)[number];

const STAGE_OF: Record<EngineId, LearningStage> = {
  'listen-select': 'discover',
  memory: 'match',
  'drag-drop': 'match',
  sorting: 'sort',
  pattern: 'sort',
  counting: 'count',
  'match-words': 'write',
  // Giving a robot orders is writing too, in a language of arrows.
  'robot-grid': 'write',
  'line-up': 'sort',
  typing: 'write',
  music: 'discover',
  pointer: 'discover',
  trace: 'write',
  maze: 'write',
  dots: 'count',
  jigsaw: 'match',
  tangram: 'match',
  differences: 'match',
  paint: 'discover',
  'grid-paint': 'match',
  crane: 'match',
  where: 'discover',
  football: 'match',
  balance: 'match',
  codes: 'write',
  order: 'sort',
  flight: 'match',
  treasure: 'sort',
  circuit: 'sort',
  pilot: 'match',
  mix: 'discover',
  lab: 'discover',
  clock: 'count',
  shop: 'count',
  fractions: 'count',
  sudoku: 'sort',
  traffic: 'sort',
  tower: 'sort',
  scales: 'count',
  share: 'count',
  compare: 'count',
  'number-line': 'count',
  lights: 'sort',
  'map-colors': 'sort',
  train: 'match',
  'odd-one-out': 'sort',
  map: 'match',
  discover: 'discover',
  calendar: 'count',
  family: 'sort',
  'secret-code': 'sort',
  quiz: 'write',
  'number-hunt': 'count',
  reach: 'count',
  chess: 'sort',
  draughts: 'sort',
  mill: 'sort',
  mancala: 'count',
  'last-marble': 'count',
  letters: 'write',
  sums: 'count',
  columns: 'count',
};

/** Where an engine belongs in a lesson. Engines this version does not know go to the middle. */
export function learningStage(engineId: string): LearningStage {
  return Object.hasOwn(STAGE_OF, engineId) ? STAGE_OF[engineId as EngineId] : 'sort';
}

export interface IdeaContext {
  /** The pictures the ideas were made from. */
  resources: readonly Resource[];
  catalog: Catalog;
  engines: EngineRegistry;
  lang: Lang;
  now: string;
  /** Makes a new id from a prefix. Pass `newId`. */
  makeId(prefix: string): string;
}

/** Turns ideas into activities that are ready to play, in the given order. */
export function ideasToActivities(ideas: readonly Idea[], context: IdeaContext): Activity[] {
  return ideas.flatMap((idea) => {
    const engine = findEngine(context.engines, idea.engineId);
    if (!engine) return [];
    const used = new Set(engine.resourceIds(idea.config));
    return activityFrom(
      {
        engine,
        template: context.catalog.templates.find((template) => template.id === idea.templateId),
        resources: context.resources.filter((resource) => used.has(resource.id) || resource.kind === 'background'),
        catalog: context.catalog,
        lang: context.lang,
        title: idea.title,
        now: context.now,
        id: context.makeId('act'),
      },
      idea.config,
    );
  });
}

export interface Lesson {
  sequence: Sequence;
  /** In the order of the lesson. Save them before the sequence that points at them. */
  activities: Activity[];
}

/** A lesson that starts with recognising and ends with producing. Within a stage the better idea comes first. */
export function ideasToSequence(ideas: readonly Idea[], context: IdeaContext & { title?: LocalizedText }): Lesson {
  const stage = (idea: Idea) => LEARNING_STAGES.indexOf(learningStage(idea.engineId));
  const activities = ideasToActivities(ideas.toSorted((a, b) => stage(a) - stage(b) || b.score - a.score), context);
  const pictures = context.resources.filter((resource) => resource.kind !== 'background');
  const subject = subjectOf(pictures, context.catalog);
  const sequence = zSequence.parse({
    schema: 1,
    id: context.makeId('seq'),
    version: 1,
    title: context.title ?? (Object.keys(subject).length > 0 ? titleWith(LESSON, subject) : MY_LESSON),
    steps: activities.map((activity) => ({ activityId: activity.id })),
    ageRange: sharedAges(activities.map((activity) => activity.ageRange)),
    color: context.catalog.categories.find((category) => category.id === pictures[0]?.category)?.color,
    origin: 'teacher',
    createdAt: context.now,
    updatedAt: context.now,
  });
  return { sequence, activities };
}
