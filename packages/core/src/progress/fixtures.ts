import { EMPTY_CATALOG, zActivity, zProfile, zWorld, type Activity, type Attempt, type Catalog, type Difficulty, type Profile, type SavedSession } from '../schema/index.ts';
import { DAY_MS } from './plays.ts';
import { scoreSession } from './score.ts';

/* Short ways to tell a story about a child. Used by tests only. */

export const NOW = '2026-05-20T10:00:00.000Z';
export const daysAgo = (days: number) => new Date(Date.parse(NOW) - days * DAY_MS).toISOString();

export function activity(id: string, changes: Partial<Omit<Activity, 'engine'>> & { engine?: string } = {}): Activity {
  const { engine = 'memory', ...rest } = changes;
  return zActivity.parse({
    schema: 1,
    id,
    version: 1,
    engine: { id: engine, version: '1.0.0' },
    title: { en: id },
    config: {},
    ageRange: [3, 12],
    createdAt: NOW,
    updatedAt: NOW,
    ...rest,
  });
}

export function profile(changes: Partial<Profile> = {}): Profile {
  return zProfile.parse({ id: 'maya', name: 'Maya', avatar: { id: 'fox', color: 'red' }, createdAt: daysAgo(90), lastPlayedAt: NOW, ...changes });
}

export function worlds(...ids: string[]): Pick<Catalog, 'worlds'> {
  const palette = { primary: 'red', secondary: 'red', accent: 'red' };
  return { worlds: ids.map((id, order) => zWorld.parse({ id, order, name: { en: id }, tagline: {}, palette, backgroundId: null })) };
}

export function catalog(changes: Partial<Catalog> = {}): Catalog {
  return { ...EMPTY_CATALOG, ...changes };
}

export interface Told extends Partial<Attempt> {
  /** When it was played. */
  ago?: number;
  /** Right the first time, out of `of`. Everything else about the play follows from these. */
  right?: number;
  of?: number;
  level?: Difficulty;
}

let plays = 0;
/** One play. Without details it is a perfect one with five questions. */
export function play(of: Activity | string, told: Told = {}): Attempt {
  const { ago = 0, right = 5, of: questions = 5, level = 1, ...rest } = told;
  const source = typeof of === 'string' ? activity(of) : of;
  const tally = { firstTry: right, questions, mistakes: questions - right, hints: 0, completed: true, ...rest };
  return {
    id: `play-${plays++}`,
    profileId: 'maya',
    activityId: source.id,
    activityVersion: source.version,
    engineId: source.engine.id,
    worldId: source.worldId,
    skills: source.skills,
    difficulty: level,
    startedAt: daysAgo(ago),
    finishedAt: daysAgo(ago),
    durationMs: questions * 10_000,
    rounds: questions,
    missed: [],
    ...tally,
    ...scoreSession(tally, source.rules),
    ...rest,
  };
}

export function session(of: Activity, told: { ago?: number; level?: Difficulty } & Partial<SavedSession> = {}): SavedSession {
  const { ago = 0, level = 1, ...rest } = told;
  return {
    id: `maya:${of.id}`,
    profileId: 'maya',
    activityId: of.id,
    activityVersion: of.version,
    seed: 1,
    difficulty: level,
    roundIndex: 2,
    startedAt: daysAgo(ago),
    updatedAt: daysAgo(ago),
    elapsedMs: 20_000,
    firstTry: 2,
    questions: 2,
    mistakes: 0,
    hints: 0,
    missed: [],
    ...rest,
  };
}
