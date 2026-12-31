// Publishing with an honest end: what is said on the screen is what really happened,
// also when two people publish at the same moment or the connection breaks in between.
import { AdminError, contentPaths, type LocalizedText, type PublishedRelease, type ReleasePreview } from '@zero1/core';
import type { Workspace } from '../../app/workspace.ts';
import { fingerprint } from './changes.ts';

export type Step = 'checking' | 'publishing' | 'arriving';

export type Outcome =
  /** `isLive` tells whether apps already get it. Null when that could not be found out. */
  | { type: 'published'; release: PublishedRelease; isLive: boolean | null }
  /** Nothing was published, because it would not be what this person has looked at. `by`: who has saved something since. */
  | { type: 'changed'; by: string[] }
  /** Somebody else was faster. */
  | { type: 'overtaken'; release: PublishedRelease }
  | { type: 'failed'; error: unknown }
  /** The connection broke, and nobody knows yet how it ended. */
  | { type: 'unknown'; error: unknown };

export interface PublishingOptions {
  /** The name of the person at the keyboard. */
  who: string;
  onStep(step: Step): void;
  fetch?: typeof fetch;
  wait?(ms: number): Promise<void>;
}

/** Pauses between looking whether a release arrived although the answer was lost. */
const SEARCH_DELAYS_MS = [500, 2_000, 4_000, 8_000];
const ARRIVAL_DELAYS_MS = [0, 500, 1_500, 3_000];
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function publishNext(workspace: Workspace, seen: ReleasePreview, words: { title: LocalizedText; notes: LocalizedText }, options: PublishingOptions): Promise<Outcome> {
  options.onStep('checking');
  try {
    const preview = await workspace.backend.previewRelease();
    if (fingerprint(preview) !== fingerprint(seen)) {
      const before = workspace.getState().items;
      await workspace.load();
      const { items, releases } = workspace.getState();
      if (releases[0]?.release >= seen.nextRelease) return { type: 'overtaken', release: releases[0] };
      const saved = [...items].flatMap(([kind, ofKind]) => [...ofKind.values()].filter((item) => item.version !== before.get(kind)?.get(item.id)?.version));
      return { type: 'changed', by: [...new Set(saved.map((item) => item.updatedBy))] };
    }
  } catch (error) {
    return { type: 'failed', error };
  }
  return run(workspace, seen.nextRelease, () => workspace.backend.publish(words), options);
}

/** Sends an earlier release out again, as a new one. */
export async function publishAgain(workspace: Workspace, earlier: number, options: PublishingOptions): Promise<Outcome> {
  options.onStep('checking');
  try {
    await workspace.loadReleases();
  } catch (error) {
    return { type: 'failed', error };
  }
  const next = Math.max(...workspace.getState().releases.map(({ release }) => release)) + 1;
  return run(workspace, next, () => workspace.backend.restoreRelease(earlier), options);
}

/** For somebody who asks once more how it ended. Fails while there is still no connection. */
export async function lookAgain(workspace: Workspace, expected: number, options: PublishingOptions): Promise<Outcome> {
  await workspace.loadReleases();
  const found = newest(workspace, expected, options.who);
  if (!found) return { type: 'failed', error: null };
  return found.publishedBy === options.who ? published(workspace, found, options) : { type: 'overtaken', release: found };
}

async function run(workspace: Workspace, expected: number, publish: () => Promise<PublishedRelease>, options: PublishingOptions): Promise<Outcome> {
  const { who, onStep, wait = pause } = options;
  onStep('publishing');
  let release: PublishedRelease;
  try {
    release = await publish();
  } catch (error) {
    const code = error instanceof AdminError ? error.code : 'server';
    // Refused before anything was written.
    if (!['offline', 'server', 'busy'].includes(code)) return { type: 'failed', error };
    const found = await findRelease(workspace, expected, who, code === 'offline', wait);
    if (found === undefined) return { type: 'unknown', error };
    if (found === null) return { type: 'failed', error };
    if (found.publishedBy !== who || code === 'busy') return { type: 'overtaken', release: found };
    release = found;
  }
  return published(workspace, release, options);
}

async function published(workspace: Workspace, release: PublishedRelease, { onStep, fetch: request = fetch, wait = pause }: PublishingOptions): Promise<Outcome> {
  onStep('arriving');
  const isLive = await hasArrived(workspace, release.release, request, wait);
  // The list is a help and not the result: when it cannot be read, the new release is still out.
  await workspace.loadReleases().catch(() => {});
  return { type: 'published', release, isLive };
}

/** What was published since then, best by this person. */
function newest(workspace: Workspace, number: number, who: string): PublishedRelease | null {
  const found = workspace.getState().releases.filter(({ release }) => release >= number);
  return found.find(({ publishedBy }) => publishedBy === who) ?? found[0] ?? null;
}

/** The same, asked for with patience. Null when there is nothing, undefined when nobody can tell. */
async function findRelease(workspace: Workspace, number: number, who: string, isPatient: boolean, wait: (ms: number) => Promise<void>): Promise<PublishedRelease | null | undefined> {
  let answer: null | undefined;
  for (const delay of isPatient ? SEARCH_DELAYS_MS : [SEARCH_DELAYS_MS[0]]) {
    await wait(delay);
    try {
      await workspace.loadReleases();
      answer = null;
      const found = newest(workspace, number, who);
      if (found) return found;
    } catch {
      answer = undefined;
    }
  }
  return answer;
}

/** Reads what every app reads. A new release may take a moment until it can be seen everywhere. */
async function hasArrived({ backend }: Workspace, number: number, request: typeof fetch, wait: (ms: number) => Promise<void>): Promise<boolean | null> {
  const file = backend.fileUrl({ hash: '', mime: 'application/json', bytes: 0 });
  const address = file.slice(0, file.length - contentPaths.file('').length) + contentPaths.channel('stable');
  let isLive: boolean | null = null;
  for (const delay of ARRIVAL_DELAYS_MS) {
    if (delay > 0) await wait(delay);
    const answer = await request(address, { cache: 'no-store' })
      .then((response) => (response.ok ? (response.json() as Promise<{ release?: number }>) : null))
      .catch(() => null);
    if (typeof answer?.release !== 'number') continue;
    isLive = answer.release >= number;
    if (isLive) break;
  }
  return isLive;
}
