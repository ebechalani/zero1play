import type { ConfigIssue, EngineLogic, PlanContext } from '../engine.ts';
import { LANGS, type Lang, type LocalizedText, type Numerals } from '../lang.ts';
import type { Library } from '../library.ts';
import type { Activity, Difficulty } from '../schema/index.ts';
import { createRng } from '../util/rng.ts';
import { usedResourceIds } from './activity.ts';
import { readConfig } from './config.ts';
import type { EngineRegistry } from './registry.ts';
import { BACKGROUND_GONE, CHARACTER_GONE, CONTENT_UNREADABLE, NOTHING_TO_PLAY, PICTURE_GONE, TITLE_MISSING } from './texts.ts';

type Content = Pick<Library, 'resource' | 'catalog'>;

/** The mascots are part of the app and need no resource. */
const BUILT_IN = ['zero', 'one'];
const LEVELS: Difficulty[] = [1, 2, 3];

/** Finds resources the way a saved activity sees them: its own frozen copies come first. */
function pinned(activity: Activity, library: Content): PlanContext['resource'] {
  const frozen = new Map(activity.snapshots.map((resource) => [resource.id, resource]));
  return (id) => frozen.get(id) ?? library.resource(id);
}

/**
 * Everything that keeps an activity from being played or would confuse a child.
 * An empty list means ready. The engine is asked for every language the activity
 * offers. Problems that only show at another level inform, but do not block.
 */
export function checkActivity(activity: Activity, library: Content, engines: EngineRegistry): ConfigIssue[] {
  const read = readConfig(activity, engines);
  if (!read.ok) return [read.issue];

  const issues: ConfigIssue[] = [];
  if (!LANGS.some((lang) => activity.title[lang]?.trim())) issues.push({ level: 'error', message: TITLE_MISSING });

  const resource = pinned(activity, library);
  for (const id of usedResourceIds(activity, engines)) {
    if (resource(id) || BUILT_IN.includes(id)) continue;
    issues.push({ level: 'warning', message: goneMessage(activity, id), resourceId: id });
  }

  const context = (lang: Lang, difficulty: Difficulty): PlanContext => ({
    lang,
    numerals: 'western',
    difficulty,
    rules: activity.rules,
    rng: createRng(1),
    catalog: library.catalog,
    resource,
  });
  const own = activity.difficulty;
  for (const difficulty of activity.adaptive ? [own, ...LEVELS.filter((level) => level !== own)] : [own]) {
    for (const lang of activity.languages) {
      for (const issue of read.engine.validate(read.config, context(lang, difficulty))) {
        issues.push(difficulty === own ? issue : { ...issue, level: 'warning' });
      }
    }
  }
  if (!issues.some((issue) => issue.level === 'error')) {
    const message = trial(read.engine, read.config, context(activity.languages[0], own));
    if (message) issues.push({ level: 'error', message });
  }
  return withoutRepeats(issues);
}

/** The last safeguard behind the engine's own checks: does it really build a round? */
function trial(engine: EngineLogic, config: unknown, context: PlanContext): LocalizedText | null {
  try {
    return engine.plan(config, context).length > 0 ? null : NOTHING_TO_PLAY;
  } catch {
    return CONTENT_UNREADABLE;
  }
}

function goneMessage({ scene }: Activity, id: string): LocalizedText {
  if (id === scene.backgroundId) return BACKGROUND_GONE;
  return id === scene.characterId ? CHARACTER_GONE : PICTURE_GONE;
}

/** The same problem in several languages or levels is told once, as an error if it is one anywhere. */
function withoutRepeats(issues: readonly ConfigIssue[]): ConfigIssue[] {
  const seen = new Map<string, ConfigIssue>();
  for (const issue of issues) {
    const key = JSON.stringify([issue.slotId, issue.resourceId, LANGS.map((lang) => issue.message[lang])]);
    if (!seen.has(key) || issue.level === 'error') seen.set(key, issue);
  }
  return [...seen.values()].sort((a, b) => Number(b.level === 'error') - Number(a.level === 'error'));
}

/** Whether this activity also makes sense on paper. */
export function isPrintable(activity: Activity, engines: EngineRegistry): boolean {
  const read = readConfig(activity, engines);
  return read.ok && (read.engine.printable?.(read.config) ?? true);
}

/** Whether another level makes another game of it. Nobody is offered a choice that changes nothing. */
export function hasLevels(activity: Activity, engines: EngineRegistry): boolean {
  const read = readConfig(activity, engines);
  return read.ok && (read.engine.levelled?.(read.config) ?? true);
}

/** Whether nothing in it can be right or wrong, such as on a page to paint on. */
export function isFree(activity: Activity, engines: EngineRegistry): boolean {
  const read = readConfig(activity, engines);
  return read.ok && read.engine.help?.(read.config) === 'none';
}

/** Thrown when an activity cannot be played at all. `issue.message` can be shown as it is. */
export class ActivityUnplayable extends Error {
  readonly issue: ConfigIssue;

  constructor(issue: ConfigIssue) {
    super(issue.message.en);
    this.name = 'ActivityUnplayable';
    this.issue = issue;
  }
}

export interface PlanOptions {
  lang: Lang;
  numerals: Numerals;
  difficulty: Difficulty;
  /** The same seed always gives the same rounds, so a child can continue later. */
  seed: number;
}

export interface PlannedActivity {
  engine: EngineLogic;
  /** Complete, up to date, and ready to hand to the stage. */
  config: unknown;
  /** Empty when the content is not enough for a single round. */
  rounds: unknown[];
}

/** Prepares an activity for playing or printing. Throws `ActivityUnplayable` when this app cannot run it. */
export function planActivity(activity: Activity, engines: EngineRegistry, library: Content, options: PlanOptions): PlannedActivity {
  const read = readConfig(activity, engines);
  if (!read.ok) throw new ActivityUnplayable(read.issue);
  const { lang, numerals, difficulty, seed } = options;
  const rounds = planRounds(read.engine, read.config, {
    lang,
    numerals,
    difficulty,
    rules: activity.rules,
    rng: createRng(seed),
    catalog: library.catalog,
    resource: pinned(activity, library),
  });
  return { engine: read.engine, config: read.config, rounds };
}

/** Engines know how many rounds a level has. A number that the teacher chose is met exactly, whatever the engine planned. */
function planRounds(engine: EngineLogic, config: unknown, context: PlanContext): unknown[] {
  const rounds = [...engine.plan(config, context)];
  const wanted = context.rules.rounds;
  if (wanted === null) return rounds;
  while (rounds.length < wanted) {
    // The random generator has moved on, so asking again brings new rounds.
    const more = engine.plan(config, context);
    if (more.length === 0) break;
    rounds.push(...more);
  }
  return rounds.slice(0, wanted);
}
