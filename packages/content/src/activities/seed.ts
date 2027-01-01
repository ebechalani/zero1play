// Activities are written as short seeds. The engines turn them into complete
// configurations, exactly as they do for a teacher in the studio.
import {
  zActivity,
  type Activity,
  type AgeRange,
  type Catalog,
  type Difficulty,
  type EngineRegistry,
  type Lang,
  type LocalizedText,
  type Resource,
  type Rules,
} from '@zero1/core';
import { CORE_IDS } from '../ids.ts';
import { text } from '../text.ts';
import { objectivesOf } from './objectives.ts';

export interface ActivitySeed {
  id: string;
  /** A template of the catalogue. It decides which engine plays this. */
  template: string;
  title: LocalizedText;
  world: string | null;
  /** The level it starts on. The app adapts from there. Default 1. */
  level?: Difficulty;
  ages: AgeRange;
  skills: string[];
  resources: string[];
  /** Engine settings on top of the template. */
  preset?: Record<string, unknown>;
  /** The last and hardest activity of its world. */
  mastery?: boolean;
  /** Carries the sign "New". `newest.ts` decides it for the games of the worlds. */
  isNew?: boolean;
  /** Only for activities about one language, such as its letters. */
  languages?: Lang[];
  background?: string;
  character?: 'zero' | 'one';
  instructions?: LocalizedText;
  rules?: Partial<Rules>;
}

export { text };
/** `range('number-', 1, 5)` gives number-1 to number-5. */
export const range = (prefix: string, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${from + i}`);
/** The pictures of all letters, in the order of the alphabet. */
export const LATIN_ALPHABET = CORE_IDS.letters.filter((id) => id.startsWith('letter-en-'));
export const ARABIC_ALPHABET = CORE_IDS.letters.filter((id) => id.startsWith('letter-ar-'));

export interface SeedContext {
  engines: EngineRegistry;
  catalog: Catalog;
  resource(id: string): Resource | undefined;
  now: string;
}

export function toActivity(seed: ActivitySeed, order: number, { engines, catalog, resource, now }: SeedContext): Activity {
  const template = catalog.templates.find((entry) => entry.id === seed.template);
  if (!template) throw new Error(`${seed.id}: the template "${seed.template}" does not exist`);
  const engine = engines[template.engineId];
  const resources = seed.resources.map((id) => {
    const found = resource(id);
    if (!found) throw new Error(`${seed.id}: the picture "${id}" does not exist`);
    return found;
  });
  const config = engine.createConfig({ resources, catalog, preset: { ...template.preset, ...seed.preset } });
  return zActivity.parse({
    schema: 1,
    id: seed.id,
    version: 1,
    engine: { id: engine.id, version: engine.version },
    templateId: template.id,
    title: seed.title,
    instructions: seed.instructions ?? {},
    languages: seed.languages ?? ['en', 'fr', 'ar'],
    worldId: seed.world,
    order,
    mastery: seed.mastery ?? false,
    isNew: seed.isNew ?? false,
    skills: seed.skills,
    objectiveIds: objectivesOf(seed.id),
    ageRange: seed.ages,
    difficulty: seed.level ?? 1,
    scene: { backgroundId: seed.background ?? null, characterId: seed.character ?? null, themeId: null, music: null },
    ...(seed.rules ? { rules: { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6, ...seed.rules } } : {}),
    config,
    createdAt: now,
    updatedAt: now,
  } satisfies Record<keyof Activity & string, unknown> | Record<string, unknown>);
}
