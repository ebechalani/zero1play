import type { ConfigIssue, EngineLogic } from '../engine.ts';
import type { LocalizedText } from '../lang.ts';
import type { Activity } from '../schema/index.ts';
import { compareVersions } from '../util/semver.ts';
import { findEngine, type EngineRegistry } from './registry.ts';
import { CONTENT_UNREADABLE, NEEDS_NEWER_APP } from './texts.ts';

export type ReadConfig = { ok: true; engine: EngineLogic; config: unknown } | { ok: false; issue: ConfigIssue };

const refuse = (message: LocalizedText): ReadConfig => ({ ok: false, issue: { level: 'error', message } });
const major = (version: string) => Number.parseInt(version, 10);

/**
 * Finds the engine of an activity and brings its configuration up to date. Never
 * throws, because this is where imported files meet the engines.
 */
export function readConfig(activity: Pick<Activity, 'engine' | 'config'>, engines: EngineRegistry): ReadConfig {
  const engine = findEngine(engines, activity.engine.id);
  const made = activity.engine.version;
  if (!engine || major(made) > major(engine.version)) return refuse(NEEDS_NEWER_APP);

  const age = compareVersions(made, engine.version);
  try {
    // A copy, so that a migration that edits in place cannot touch the stored activity.
    const current = age < 0 && engine.migrate ? engine.migrate(structuredClone(activity.config), made) : activity.config;
    const parsed = engine.schema.safeParse(current);
    if (parsed.success) return { ok: true, engine, config: parsed.data };
  } catch {
    // A migration that stumbles over damaged content ends up here, like content that does not match.
  }
  // Slightly newer content usually just works. When it does not, an update of the app is the way out.
  return refuse(age > 0 ? NEEDS_NEWER_APP : CONTENT_UNREADABLE);
}
