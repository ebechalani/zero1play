import type { Requirements } from '../schema/index.ts';
import { compareVersions } from '../util/semver.ts';

/** What this app can offer to a pack. */
export interface AppVersions {
  app: string;
  engines: Readonly<Record<string, string>>;
}

/**
 * What has to be newer before a pack can be used, or null when nothing has to. An
 * engine that is newer than the pack is fine, because engines upgrade the
 * activities of older versions.
 */
export function tooOldFor(requires: Requirements, versions: AppVersions): 'app' | 'engine' | null {
  if (compareVersions(versions.app, requires.app) < 0) return 'app';
  const { engines } = versions;
  const tooOld = Object.entries(requires.engines).some(([id, needed]) => !Object.hasOwn(engines, id) || compareVersions(engines[id], needed) < 0);
  return tooOld ? 'engine' : null;
}
